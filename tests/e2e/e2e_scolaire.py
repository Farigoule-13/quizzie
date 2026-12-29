"""Mode Scolaire (v1.0.0-rc.19) : réglages à 320 px, stock insuffisant, partie entière avec rechargement, bilan, revanches
jusqu'à épuisement du stock, équipes avec vote, séparation d'avec la soirée, hors ligne."""
import os, re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
SHOTS = '/tmp/shots-scolaire'; os.makedirs(SHOTS, exist_ok=True)
errors = []
def check(ok, msg):
    print(('✓ ' if ok else '✗ ') + msg)
    if not ok: errors.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 320, 'height': 700}, has_touch=True, reduced_motion='reduce', locale='fr-FR')
    pg = ctx.new_page(); pg.set_default_timeout(8000); offline = [False]
    pg.on('console', lambda m: errors.append('console : ' + m.text) if m.type == 'error' and not offline[0] else None)
    pg.on('pageerror', lambda e: errors.append('erreur : ' + str(e)))
    ev = lambda js: pg.evaluate("async()=>{const m=await import('./js/app.js');" + js + "}")
    btn = lambda name, **k: pg.get_by_role('button', name=name, **k)
    fits = lambda: pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
    pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée')
    check(ev("return m.app.school.size;") == 3648 and ev("return m.app.loadErrors.length;") == 0, '3 648 questions scolaires chargées, aucune erreur')
    check(ev("return [...m.app.bank.byId.values()].filter(q=>q.classe).length;") == 0, 'aucune question scolaire dans la banque de soirée')
    pg.screenshot(path=f'{SHOTS}/0-accueil.png'); check(fits(), 'accueil sans défilement horizontal')

    # Accueil → Mode Scolaire → joueurs → jeu : le mode est déjà choisi.
    btn('🎒 Mode Scolaire').click(); btn('👤 Chacun pour soi').click()
    while not btn('Joueurs : un de moins').is_disabled() and ev("return m.app.draft.people.length;") > 2: btn('Joueurs : un de moins').click()
    btn('Choisir le jeu').click()
    card = pg.locator('.school-card'); card.wait_for()
    check(card.get_by_role('button', name='Troisième, 388 questions').get_attribute('aria-pressed') == 'true', 'classe de 3e choisie d’office')
    check(card.get_by_role('button', name='Quatrième, bientôt').is_disabled(), 'classes sans question grisées')
    check(pg.locator('.carte-active').count() == 0, 'pas de thèmes à la carte')
    small = pg.evaluate("[...document.querySelectorAll('.school-card button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<48||r.height<48}).length")
    check(small == 0, f'boutons d’au moins 48 px ({small} trop petits)'); check(fits(), 'réglages sans défilement horizontal')
    card.scroll_into_view_if_needed(); pg.screenshot(path=f'{SHOTS}/1-reglages.png')
    card.get_by_role('button', name=re.compile('^Mathématiques')).click()
    check('Mathématiques · 20 questions' in pg.locator('button.selected').inner_text(), 'une seule matière')
    check(card.get_by_text('Déroulé des manches').count() == 0, 'pas de déroulé pour une seule matière')
    [card.get_by_role('button', name=re.compile(f'^{x}')).click() for x in ('SVT', 'Histoire', 'Français', 'Physique', 'Technologie')]
    check(card.get_by_role('button', name='✓ Toutes').get_attribute('aria-pressed') == 'true', 'les six matières = toutes')

    # Stock insuffisant : proposer d'élargir.
    ev("const d=m.app.draft; d.opts.scolaire={matieres:['svt'],length:30}; d.difficulty='facile'; m.go('mode');")
    pg.wait_for_selector('text=Pas assez de questions nouvelles pour ce choix (20 disponibles)')
    btn('Jouer', exact=True).click(); dlg = pg.locator('.dialog'); dlg.wait_for(); pg.screenshot(path=f'{SHOTS}/2-stock.png')
    labels = dlg.get_by_role('button').all_inner_texts()
    check(any('Mélanger toutes les matières' in x for x in labels) and any('Mélangé' in x for x in labels), f'propositions : {labels}')
    dlg.get_by_role('button', name='Mélanger toutes les matières').click(); ev("m.app.draft.opts.scolaire.length=20; m.app.render();"); pg.wait_for_selector('text=Troisième · Mathématiques')
    pg.screenshot(path=f'{SHOTS}/3-regles.png'); check(fits(), 'règles sans défilement horizontal')

    votes = []
    def play(label, wrong_every=0, reload_at=None, limit=700):
        """Joue la partie en touchant les boutons ; se trompe toutes les `wrong_every` questions."""
        n, reloaded = 0, False
        for _ in range(limit):
            st = ev("const s=m.app.game?.state; if(!s?.meta) return null; const t=s.turns[s.step.turn]; return {name:s.step.name,paused:!!m.app.game.ui.paused,good:t?m.bankOf(s).byId.get(t.qid).choix[m.bankOf(s).byId.get(t.qid).solution]:null,done:s.turns.filter(x=>x.answer!=null).length};")
            if not st: pg.wait_for_timeout(100); continue
            if st['name'] == 'podium': return n
            if reload_at and st['done'] >= reload_at and not reloaded:
                reloaded = True; pg.reload(); btn(re.compile('Reprendre')).first.click(); btn(re.compile('Reprendre')).first.click(); pg.wait_for_timeout(100)
                check(ev("return m.app.game.state.turns.filter(t=>t.answer!=null).length;") >= reload_at, f'{label} : reprise après rechargement'); continue
            if st['name'] == 'vote':
                if btn('Valider le vote').count():
                    votes.append(pg.locator('.vote-row').count()); check(pg.locator('text=Quelle matière ?').count() == 1, 'vote de la matière')
                    pg.screenshot(path=f'{SHOTS}/{label}-vote.png'); btn(re.compile('^Une voix de plus')).first.click(); btn('Valider le vote').click()
                else: pg.screenshot(path=f'{SHOTS}/{label}-manche.png'); btn(re.compile('C’est parti|Lancer la roue')).click()
                pg.wait_for_timeout(1200 if pg.locator('.overlay').count() else 50); continue
            if st['name'] == 'handoff': btn('Prêts !').click(); continue
            if st['name'] == 'question':
                n += 1
                if n == 1:
                    pg.screenshot(path=f'{SHOTS}/{label}-question.png'); check(pg.locator('.q-context').count() == 0 and 'Programme de' not in pg.inner_text('body'), f'{label} : aucun indice de chapitre avant la réponse')
                opts = pg.locator('.choices button'); k = next(i for i in range(4) if opts.nth(i).inner_text().split('\n')[-1].strip().split(' : ')[-1].strip() == st['good'].split(' : ')[-1].strip())
                opts.nth((k + 1) % 4 if wrong_every and n % wrong_every == 0 else k).click()
                pg.wait_for_selector('.verdict')
                if n <= 2: pg.screenshot(path=f'{SHOTS}/{label}-correction{n}.png'); check('À retenir' in pg.inner_text('body') and 'Programme de 3e' in pg.inner_text('body'), f'{label} : règle et notion après la réponse')
                check(fits(), f'{label} : largeur') if not fits() else None
                continue
            if st['name'] == 'correction': btn('Au suivant').click(); continue
            if st['name'] == 'tiebreak-intro': btn('Lancer le départage').click(); continue
        return n
    btn('C’est parti !').click()
    n = play('solo', wrong_every=3, reload_at=5)
    check(ev("return m.app.game.state.step.name;") == 'podium' and n >= 20, f'partie à 2 joueurs finie ({n} questions)')
    qs = ev("const s=m.app.game.state; return s.turns.map(t=>m.app.school.byId.get(t.qid)).map(q=>q&&[q.classe,q.niveau]);")
    check(all(q and q[0] == '3e' for q in qs) and all(q[1] == 1 for q in qs[:20]), 'toutes les questions sont de 3e, au niveau choisi')
    rep = pg.locator('.school-report'); rep.scroll_into_view_if_needed(); pg.screenshot(path=f'{SHOTS}/4-bilan.png')
    check('Bilan par matière' in rep.inner_text() and 'Joueur 1' in rep.inner_text(), 'bilan par matière et par joueur')
    pg.locator('.school-review summary').click(); pg.screenshot(path=f'{SHOTS}/5-a-revoir.png', full_page=True)
    check(pg.locator('.school-review li').count() == ev("return m.app.game.state.turns.filter(t=>!t.correct).length;"), 'toutes les erreurs sont à revoir'); check(fits(), 'bilan sans défilement horizontal')
    # Revanches : la banque s'épuise, puis reprend les questions vues, sans bloquer.
    ev("const x=m.app.game.state.meta; x.difficulty='melange'; x.opts={matieres:['svt']};") # une seule matière : 60 questions
    for i in range(1, 6):
        btn('Revanche').click(); pg.wait_for_timeout(200)
        n = play(f'revanche{i}', wrong_every=2)
        if ev("return m.app.game.state.step.name;") != 'podium': break
    check(i == 5 and ev("return m.app.game.state.step.name;") == 'podium' and ev("return m.app.game.ui.allowSeen;"), '5 revanches jouées ; questions déjà vues reprises quand le stock est épuisé')
    btn('📊 La soirée').click(); pg.wait_for_selector('text=Scolaire'); pg.screenshot(path=f'{SHOTS}/6-soiree.png')
    check('3e · toutes les matières' in pg.inner_text('body'), 'statistiques : matières lisibles')

    # En équipes, vote de la matière à chaque manche, 390 px.
    pg.set_viewport_size({'width': 390, 'height': 844})
    ev("const d=m.startDraftFromSoiree(); const P=await import('./js/roster/people.js'); d.config='teams'; d.teamCount=2; d.people=P.resizePeople(d.people,5); m.reshuffleTeams(); d.mode='scolaire'; d.difficulty='melange'; d.opts={scolaire:{how:'vote',length:10}}; m.go('explain',{allowSeen:true});")
    btn('C’est parti !').click(); pg.wait_for_timeout(400); n = play('equipes', wrong_every=4)
    themes = ev("return m.app.game.state.rounds.map(r=>r.theme);")
    check(ev("return m.app.game.state.step.name;") == 'podium' and all(re.match('sc:3e/', t) for t in themes) and len(themes) == 3 and votes == [4, 4, 4], f'équipes, vote par manche : {themes}')
    ev("const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,1); d.mode='scolaire'; d.timer=30; d.opts={scolaire:{how:'hasard',length:10,scale:1}}; m.go('explain',{allowSeen:true});")
    btn('C’est parti !').click(); pg.wait_for_timeout(400); n = play('seul')
    check(n == 10 and ev("return m.scoresAny(m.app.game.state)[0];") == 10, 'seul, 10 questions à 1 point, chrono de 30 s'); check('Sans faute' in pg.inner_text('body'), 'sans faute : message de fin')
    # La soirée ne voit jamais le scolaire.
    r = ev("const d=m.startDraftFromSoiree(); d.config='solo'; d.mode='apero'; d.opts={}; await m.startGame(); const c=m.currentProposals(); m.lockVote(c,{[c[0]]:1}); return m.app.game.state.turns.every(t=>m.app.bank.byId.has(t.qid)&&!m.app.school.byId.has(t.qid));")
    check(r, 'Apéro après une partie scolaire : seulement des questions de soirée')
    # Hors ligne après un premier chargement.
    pg.goto(BASE); pg.wait_for_function('navigator.serviceWorker.controller!==null', timeout=60000); offline[0] = True; ctx.set_offline(True)
    pg.reload(); pg.wait_for_selector('text=Mode Scolaire', timeout=60000); check(ev("return m.app.school.size;") == 3648, 'hors ligne : banque scolaire disponible'); b.close()
print('=== AUCUNE ERREUR ===' if not errors else errors); sys.exit(bool(errors))
