"""La Roulette (v1.0.0-rc.17) : nombre de questions par manche au choix, puis une partie entière sur un seul téléphone."""
import os, re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
SHOTS = '/tmp/shots-roulette'; os.makedirs(SHOTS, exist_ok=True)
errors = []
def check(ok, msg):
    print(('✓ ' if ok else '✗ ') + msg)
    if not ok: errors.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    pg = b.new_context(viewport={'width': 320, 'height': 700}, has_touch=True, reduced_motion='reduce', locale='fr-FR').new_page()
    pg.set_default_timeout(6000)
    pg.on('console', lambda m: errors.append('console : ' + m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errors.append('erreur : ' + str(e)))
    ev = lambda js: pg.evaluate("async()=>{const m=await import('./js/app.js');" + js + "}")
    pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée')
    ev("await m.ensureSoiree(); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,2); d.mode='roulette'; d.opts={}; m.go('mode');")
    card = pg.locator('.roulette-format'); card.wait_for()
    plan = lambda: ev("return m.stockCheck(m.app.draft).plan;")
    check(plan()['format'] == [2, 2, 2], 'conseil à 2 joueurs : 6 questions chacun')
    card.scroll_into_view_if_needed(); pg.screenshot(path=f'{SHOTS}/1-reglage-320.png')
    small = pg.evaluate("[...document.querySelectorAll('.roulette-format button')].filter(b=>{const r=b.getBoundingClientRect();return r.width<48||r.height<48}).length")
    check(small == 0, f'boutons d’au moins 48 px ({small} trop petits)')
    check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'pas de défilement horizontal à 320 px')
    card.get_by_role('button', name='12 questions par manche').click(); check(plan()['format'] == [4, 4, 4], 'raccourci 12')
    card.get_by_role('button', name='Duo : un de moins').click(); card.get_by_role('button', name='Cash : un de plus').click()
    check(plan()['format'] == [3, 4, 5], 'réglage fin 3 · 4 · 5')
    check('12 questions par joueur et par manche' in card.inner_text() and '72 en tout' in card.inner_text(), 'total affiché')
    for _ in range(6):
        for n in ('Duo', 'Carré', 'Cash'):
            x = card.get_by_role('button', name=f'{n} : un de moins')
            if x.is_enabled(): x.click()
    check(sum(plan()['format']) == 1, 'au moins une question par manche')
    card.get_by_role('button', name='conseillé').click(); check(plan()['format'] == [2, 2, 2], 'retour au conseil')
    card.get_by_role('button', name='En fin de partie').click(); check(plan()['questions'] == 38 and plan()['superCash'] == 'fin', 'Super Cash final : 36 + 2 questions')
    card.get_by_role('button', name='En fin de partie').scroll_into_view_if_needed(); pg.screenshot(path=f'{SHOTS}/2-super-320.png')
    check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'pas de défilement horizontal avec le Super Cash')
    # Grandes tablées et longues manches : la roue propose toujours quatre thèmes.
    for players, f in ((8, [2, 1, 1]), (8, [4, 4, 4]), (12, [3, 3, 3])):
        r = ev(f"const d=m.app.draft; const {{newPerson}}={{}}; const base=d.people; const P=await import('./js/roster/people.js'); d.people=P.resizePeople(base,{players}); d.opts={{roulette:{{format:{f}}}}}; const c=m.stockCheck(d); if(!c.ok) return {{ok:false}}; const t=performance.now(); await m.startGame(); const k=m.currentProposals(); const ms=performance.now()-t; return {{ok:true,n:k.length,ms}};")
        check(r['ok'] and r['n'] == 4, f'{players} joueurs, {f} : {r}')
        ev("const d=m.startDraftFromSoiree(); d.config='solo'; d.mode='roulette'; m.app.game=null;")
    # Partie entière : 2 joueurs, 2 manches de 3 Duo, 2 Carré, 1 Cash.
    ev("const P=await import('./js/roster/people.js'); const d=m.app.draft; d.people=P.resizePeople(d.people,2); d.opts={roulette:{length:2,format:[3,2,1],superCash:'manches'}}; m.go('explain');")
    pg.wait_for_selector('text=3 Duo · 2 Carré · 1 Cash · 💥 1 Super Cash'); pg.get_by_role('button', name='C’est parti !').click()
    seen, reloaded = [], False
    for step in range(600):
        st = ev("const s=m.app.game?.state; return s?{name:s.step.name,n:s.turns.filter(t=>t.answer!=null||t.oralOk!=null||t.typed!=null).length}:null;")
        if st and st['name'] == 'podium': break
        if st and st['n'] >= 5 and not reloaded:
            reloaded = True; pg.reload(); pg.get_by_role('button', name=re.compile('Reprendre')).first.click(); pg.wait_for_timeout(200)
            check(ev("return m.app.game.state.turns.filter(t=>t.answer!=null||t.oralOk!=null||t.typed!=null).length;") >= 5, 'reprise après rechargement'); continue
        if pg.locator('.overlay', has_text=re.compile('Dépouillement|ÉGALITÉ')).count(): pg.wait_for_timeout(200); continue
        box = pg.locator('input.input:visible, textarea:visible')
        if box.count() and pg.locator('.dialog').count() == 0 and not box.first.input_value(): box.first.fill('réponse')
        names = ['Reprendre', 'Lancer le départage', 'Vote à main levée', 'Dépouiller', 'Je suis', 'Prêt', 'Valider', 'Refus', 'Faux', 'Non', 'Au suivant', 'Suivant', 'Continuer', 'Manche', 'Voir', 'C’est parti', 'Classement', 'Podium', 'Tirage']
        votes = pg.locator('[aria-label^="Vote de"]')
        if votes.count():
            for i in range(votes.count()):
                x = votes.nth(i).locator('button').first
                if x.get_attribute('aria-pressed') != 'true': x.click()
        if pg.locator('.super-cash').count(): pg.screenshot(path=f'{SHOTS}/3-annonce.png')
        if pg.locator('.banner.danger').count(): pg.screenshot(path=f'{SHOTS}/4-question.png')
        if pg.locator('text=−5').count() and pg.locator('.verdict').count(): pg.screenshot(path=f'{SHOTS}/5-correction.png')
        ch = pg.locator('.choices button:enabled')
        if ch.count(): ch.first.click(); pg.wait_for_timeout(60); continue
        for nm in names:
            x = pg.locator('button:enabled:visible', has_text=re.compile('^\\W*' + nm))
            if x.count(): x.first.click(); break
        else:
            seen.append(pg.locator('button:visible').all_inner_texts())
            if len(seen) > 200: break
        pg.wait_for_timeout(120)
    s = ev("const s=m.app.game.state; const T=s.turns.filter(t=>!t.tb); return {step:s.step.name,n:T.length,aids:T.map(t=>t.aid)};")
    check(s['step'] == 'podium' and s['n'] == 28, f"partie finie : {s['n']} questions (28 attendues), étape {s['step']}")
    check(s['aids'] == ([2] * 6 + [4] * 4 + [0] * 4) * 2, 'ordre Duo, Carré, Cash respecté dans chaque manche')
    sc = ev("const E=await import('./js/core/engine.js'); const s=m.app.game.state; return {sup:s.turns.filter(t=>t.superCash).map(t=>E.turnPoints(s,t)),tot:E.scores(s)};")
    check(len(sc['sup']) == 4 and all(x in (5, -5) for x in sc['sup']) and -5 in sc['sup'], f"Super Cash : {sc}")
    if s['step'] != 'podium': print(seen[-1:], pg.inner_text('body')[:600])
    pg.screenshot(path=f'{SHOTS}/9-fin.png'); b.close()
print('=== AUCUNE ERREUR ===' if not errors else errors); sys.exit(bool(errors))
