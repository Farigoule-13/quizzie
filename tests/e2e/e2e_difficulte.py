"""Choix de la difficulté (v1.0.0-rc.28) : écran à 320 et 390 px, puis tirage réel de chaque mode sur toute la banque.
Usage : python3 tests/e2e/e2e_difficulte.py [http://localhost:8765/quiz-party/]"""
import os, re, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
OUT = '/tmp/shots-difficulte'; os.makedirs(OUT, exist_ok=True); errors = []
WANT = {'facile': [1], 'moyen': [2], 'difficile': [3], 'facile-moyen': [1, 2], 'melange': [1, 2, 3]}
def check(ok, what):
    if not ok: errors.append(what); print('  ✗', what)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    for width in (320, 390):
        pg = b.new_context(viewport={'width': width, 'height': 780}, locale='fr-FR').new_page()
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_selector('text=Nouvelle soirée')
        ev = lambda js: pg.evaluate("async()=>{const m=await import('./js/app.js');" + js + '}')
        ev("await m.ensureSoiree();const d=m.startDraftFromSoiree();d.config='solo';while(d.people.length<3)d.people.push({id:'x'+d.people.length,name:''});d.people=d.people.slice(0,3);d.mode='apero';d.pads=false;m.app.draft=d;m.go('mode');")
        btns = pg.locator('[aria-label^="Difficulté"] button'); check(btns.count() == 5, 'cinq choix')
        for i, name in enumerate(WANT):
            btns.nth(i).click(); check(ev('return m.app.draft.difficulty') == name, f'bouton {i} → {name}')
            check(pg.locator('[aria-label^="Difficulté"] [aria-pressed="true"]').count() == 1, 'un seul bouton allumé')
        btns.nth(3).click(); btns.nth(3).scroll_into_view_if_needed(); pg.screenshot(path=f'{OUT}/{width}.png')
        check(all(x['height'] >= 48 for x in [btns.nth(i).bounding_box() for i in range(5)]), 'boutons de 48 px'); check(pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'défilement horizontal à {width}')
        check(btns.evaluate_all('l=>l.every(e=>e.scrollWidth<=e.clientWidth)'), f'texte coupé à {width}')
        pg.get_by_role('button', name='Jouer', exact=True).click(); pg.wait_for_selector('text=Difficulté : Facile et moyen')
    for mode in ('apero', 'risque', 'roulette', 'relais', 'grandpari', 'duel'):
        for name, want in WANT.items():
            got = ev(f"const d=m.app.draft;d.mode='{mode}';d.opts={{}};d.difficulty='{name}';d.config='solo';d.people=d.people.slice(0,{2 if mode == 'duel' else 3});while(d.people.length<{2 if mode == 'duel' else 3})d.people.push({{id:'y'+d.people.length,name:''}});await m.startGame({{allowSeen:true}});"
                     + ("m.duelStartRound();const ids=m.app.game.events.at(-1).ids.flat();" if mode == 'duel' else "const q=m.currentProposals();m.lockVote(q,{[q[0]]:3});const e=m.app.game.events.at(-1);const ids=(e.items??e.reservation.flatMap(r=>r.ids)).map(x=>x.id??x);")
                     + "const l=[...new Set(ids.map(i=>m.app.bank.byId.get(i).niveau))].sort();const vf=m.vfPool(d.difficulty,new Set()).map(x=>x.niveau);await m.abandonGame();return {n:ids.length,l,vf:[...new Set(vf)].sort()}")
            check(got['n'] and set(got['l']) <= set(want) and got['vf'] == want, f'{mode} {name} : {got}')
        print(mode, 'dernier :', got)
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else '\n'.join(errors)); sys.exit(bool(errors))
