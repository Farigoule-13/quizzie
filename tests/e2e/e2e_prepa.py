"""Prépa et Scolaire Cash (v1.0.0-rc.24) : filières à 320 px, partie à quatre choix, partie sans propositions (validation,
refus, « je ne sais pas », rectification, rechargement, bilan, revanche), équipes, joueur seul, affichage PC, hors ligne."""
import os, re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
SHOTS = '/tmp/shots-prepa'; os.makedirs(SHOTS, exist_ok=True)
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
    shot = lambda n, **k: pg.screenshot(path=f'{SHOTS}/{n}.png', **k)
    pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée')
    check(ev("return [m.app.school.size,m.app.schoolCash.size,m.app.loadErrors.length];") == [3648, 3893, 0], '3 648 QCM scolaires, 3 893 questions sans propositions, aucune erreur')
    check(ev("return [...m.app.school.byId.values()].some(q=>q.cash)||[...m.app.bank.byId.values()].some(q=>q.classe);") is False, 'aucune question sans choix en Scolaire, aucune question scolaire en soirée')

    # Réglages à 320 px : Prépa → filière → matières.
    btn('🎒 Mode Scolaire').click(); btn('👤 Chacun pour soi').click()
    while ev("return m.app.draft.people.length;") > 2: btn('Joueurs : un de moins').click()
    btn('Choisir le jeu').click(); card = pg.locator('.school-card'); card.wait_for()
    check(card.get_by_text('Filière').count() == 0, 'pas de filière en 3e')
    card.get_by_role('button', name=re.compile('Classe préparatoire, ')).click()
    check(card.get_by_role('button', name=re.compile('^MPSI')).get_attribute('aria-pressed') == 'true', 'MPSI choisie d’office')
    check(card.get_by_role('group', name=re.compile('^Filière')).get_by_role('button').count() == 9, 'neuf filières, en deux années')
    card.get_by_role('button', name=re.compile('^BCPST 2e année')).click()
    check(card.get_by_role('button', name=re.compile('^Informatique')).count() == 0 and card.get_by_role('button', name=re.compile('^SVT')).count() == 1, 'BCPST 2e année : SVT oui, informatique non')
    card.get_by_role('button', name=re.compile('^PT, ')).click()
    check(card.get_by_role('button', name=re.compile('^Sciences de l’ingénieur')).count() == 1, 'PT : sciences de l’ingénieur')
    small = pg.evaluate("[...document.querySelectorAll('.school-card button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<48||r.height<48}).length")
    check(small == 0 and fits(), 'boutons d’au moins 48 px, sans défilement horizontal'); card.scroll_into_view_if_needed(); shot('1-filieres'); shot('1-filieres-entier', full_page=True)

    def step(): return ev("const s=m.app.game?.state; return s?.meta?{name:s.step.name,turn:s.step.turn,done:s.turns.filter(t=>t.done).length}:null;")
    def play(label, judge=None, reload_at=None):
        n, seen_reload = 0, False
        for _ in range(900):
            st = step()
            if not st: pg.wait_for_timeout(80); continue
            if not fits(): check(False, f'{label} : débordement ({st["name"]})')
            if st['name'] == 'podium': return n
            if st['name'] == 'vote':
                if btn('Valider le vote').count(): btn(re.compile('^Une voix de plus')).first.click(); btn('Valider le vote').click()
                else: btn(re.compile('C’est parti|Lancer la roue')).click()
                pg.wait_for_timeout(1200 if pg.locator('.overlay').count() else 50); continue
            if st['name'] == 'handoff': btn('Prêts !').click(); continue
            if st['name'] == 'question':
                n += 1
                if judge is None:
                    k = ev("const g=m.app.game.state,q=m.bankOf().byId.get(g.turns[g.step.turn].qid); return q.choix[q.solution];")
                    pg.locator('.choices button').filter(has=pg.get_by_text(k, exact=True)).first.click() if pg.locator('.choices button').filter(has=pg.get_by_text(k, exact=True)).count() else pg.locator('.choices button').first.click()
                    pg.wait_for_selector('.verdict'); continue
                if n == 1:
                    shot(f'{label}-question'); check(pg.locator('.choices button').count() == 0, f'{label} : aucune proposition affichée')
                    sol = ev("const g=m.app.game.state,q=m.bankOf().byId.get(g.turns[g.step.turn].qid); return q.explication;"); check(sol not in pg.inner_text('body'), f'{label} : rien de la solution avant la réponse')
                if n % 5 == 0: btn('Je ne sais pas (0)').click(); pg.wait_for_selector('.verdict.pass'); continue
                btn('J’ai répondu à voix haute').click(); pg.wait_for_selector('text=Solution'); continue
            if st['name'] == 'judge':
                if reload_at and st['done'] >= reload_at and not seen_reload:
                    seen_reload = True; pg.reload(); btn(re.compile('Reprendre')).first.click(); btn(re.compile('Reprendre')).first.click(); pg.wait_for_selector('text=Solution')
                    check(step()['name'] == 'judge', f'{label} : reprise au milieu d’une validation')
                q = ev("const g=m.app.game.state,q=m.bankOf().byId.get(g.turns[g.step.turn].qid); return {r:q.refus??[],c:q.critere??'',cash:!!q.cash};")
                body = pg.inner_text('body')
                if q['r'] and not getattr(play, 'refus', False): play.refus = True; shot(f'{label}-validation'); check('À refuser' in body and q['r'][0] in body, f'{label} : réponses à refuser affichées')
                if q['c'] and not getattr(play, 'crit', False): play.crit = True; shot(f'{label}-critere'); check(q['c'] in body, f'{label} : critère affiché')
                btn(re.compile('^✓ Accordé' if judge(n) else '^✗ Refusé')).click(); continue
            if st['name'] == 'correction':
                if judge and n == 2:
                    before = ev("return m.scoresAny(m.app.game.state);"); btn('↺ Rectifier l’arbitrage').click(); after = ev("return m.scoresAny(m.app.game.state);"); check(before != after, f'{label} : arbitrage rectifié ({before} → {after})'); btn('↺ Rectifier l’arbitrage').click(); shot(f'{label}-correction')
                if n == 1: check('Programme de ' in pg.inner_text('body'), f'{label} : notion du programme'); shot(f'{label}-correction1')
                btn('Au suivant').click(); continue
            if st['name'] == 'tiebreak-intro': btn('Lancer le départage').click(); continue
        return n
    # Partie à quatre choix en PT, maths et SII.
    card.get_by_role('button', name=re.compile('^Mathématiques')).click(); card.get_by_role('button', name=re.compile('^Sciences de l’ingénieur')).click()
    btn('Jouer', exact=True).click(); pg.wait_for_selector('text=Classe préparatoire PT · '); shot('2-regles'); btn('C’est parti !').click(); pg.wait_for_timeout(300)
    n = play('pt'); r = ev("return m.app.game.state.turns.map(t=>m.app.school.byId.get(t.qid)).map(q=>[q.matiere,q.filieres.some(f=>f.startsWith('PT:')&&f.endsWith('-'))]);")
    check(n >= 20 and all(x[1] and x[0] in ('maths', 'sii') for x in r), f'PT : {n} questions, toutes au programme de PT, en maths ou SII'); check('Bilan par matière' in pg.inner_text('body'), 'bilan affiché'); shot('3-bilan')

    # Scolaire Cash : le choix de filière est repris.
    btn('Changer de mode').click(); pg.locator('button.selectable', has_text='SCOLAIRE CASH').click()
    check(card.get_by_role('button', name=re.compile('^PT, ')).get_attribute('aria-pressed') == 'true', 'Scolaire Cash : filière PT reprise')
    check(card.get_by_role('button', name=re.compile('Troisième')).is_disabled(), 'Scolaire Cash : 3e indisponible (QCM non triés)'); card.scroll_into_view_if_needed(); shot('4-cash-reglages')
    card.get_by_role('button', name=re.compile('^MP, ')).click(); check(fits(), 'réglages Cash sans défilement horizontal')
    btn('Jouer', exact=True).click(); pg.wait_for_selector('text=Aucune proposition'); shot('5-cash-regles'); btn('C’est parti !').click(); pg.wait_for_timeout(300)
    n = play('cash', judge=lambda i: i % 3 != 0, reload_at=4)
    s = ev("const s=m.app.game.state; return {name:s.step.name,aids:[...new Set(s.turns.map(t=>t.aid))],ok:s.turns.every(t=>m.app.schoolCash.byId.get(t.qid).filieres.some(f=>f.startsWith('MP:'))),cash:s.turns.filter(t=>m.app.schoolCash.byId.get(t.qid).cash).length,score:m.scoresAny(s),calc:s.meta.units.map((_,u)=>s.turns.filter(t=>t.unit===u&&!t.tb&&t.oralOk).reduce((a,t)=>a+t.level,0)),wrong:s.turns.filter(t=>!t.oralOk).length};")
    check(s['name'] == 'podium' and s['aids'] == [0] and s['ok'] and s['score'] == s['calc'], f'MP sans propositions : {n} questions, dont {s["cash"]} de fiches cash, scores {s["score"]}')
    check('Bilan par matière' in pg.inner_text('body'), 'bilan par matière'); pg.locator('.school-review summary').click(); check(pg.locator('.school-review li').count() == s['wrong'], 'toutes les erreurs sont à revoir'); shot('6-cash-bilan', full_page=True)
    seen = ev("return m.app.game.state.turns.map(t=>t.qid);"); btn('Revanche').click(); pg.wait_for_timeout(300); play('cash-revanche', judge=lambda i: True)
    check(not set(seen) & set(ev("return m.app.game.state.turns.map(t=>t.qid);")), 'revanche : aucune question répétée')
    btn('📊 La soirée').click(); pg.wait_for_selector('text=Scolaire Cash'); check('MP · ' in pg.inner_text('body'), 'statistiques : mode et filière lisibles')

    # Équipes avec vote de la matière ; joueur seul en affichage PC avec chrono.
    pg.set_viewport_size({'width': 390, 'height': 844})
    ev("const d=m.startDraftFromSoiree(); const P=await import('./js/roster/people.js'); d.config='teams'; d.teamCount=3; d.people=P.resizePeople(d.people,6); m.reshuffleTeams(); d.mode='scolaire-cash'; d.difficulty='melange'; d.opts={'scolaire-cash':{classe:'prepa',filiere:'PCSI',how:'vote',length:10}}; m.go('explain');")
    btn('C’est parti !').click(); pg.wait_for_timeout(300); play('cash-equipes', judge=lambda i: i % 4 != 1)
    check(step()['name'] == 'podium' and all(t.startswith('sc:prepa~PCSI/') for t in ev("return m.app.game.state.rounds.map(r=>r.theme);")), 'trois équipes, vote de la matière, PCSI')
    pg.set_viewport_size({'width': 1366, 'height': 768}); ev("await m.saveSettings({display:'pc'}); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,1); d.mode='scolaire-cash'; d.timer=60; d.opts={'scolaire-cash':{classe:'prepa',filiere:'BCPST2',length:10}}; m.go('explain');")
    check('jugez vous-même' in pg.inner_text('body'), 'seul : règle adaptée'); btn('C’est parti !').click(); pg.wait_for_timeout(300); play('cash-seul-pc', judge=lambda i: True)
    check(step()['name'] == 'podium', 'seul, affichage PC, chrono de 60 s'); shot('7-pc')
    # Hors ligne.
    pg.goto(BASE); pg.wait_for_function('navigator.serviceWorker.controller!==null', timeout=60000); offline[0] = True; ctx.set_offline(True)
    pg.reload(); pg.wait_for_selector('text=Mode Scolaire', timeout=60000); check(ev("return m.app.schoolCash.size;") == 3893, 'hors ligne : prépa et questions cash disponibles'); b.close()
print('=== AUCUNE ERREUR ===' if not errors else errors); sys.exit(bool(errors))
