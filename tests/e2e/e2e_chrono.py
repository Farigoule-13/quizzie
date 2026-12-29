"""Chrono par question (v1.0.0-rc.25) : le bouton choisi s'allume, le chrono est rappelé, il défile, se fige en pause,
et un temps écoulé vaut 0. Cinq modes, chacun pour soi et en équipes. Vérifie aussi réflexion et jokers du Grand Pari.
Usage : python3 tests/e2e/e2e_chrono.py [http://localhost:8765/quiz-party/]"""
import os, re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
OUT = '/tmp/shots-chrono'; os.makedirs(OUT, exist_ok=True)
errors = []
def check(ok, what):
    if not ok: errors.append(what)
MODES = [('apero', 20), ('risque', 30), ('roulette', 20), ('scolaire', 90), ('scolaire-cash', 60)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None, args=['--no-sandbox'])
    def start(width):
        ctx = b.new_context(viewport={'width': width, 'height': 800}, reduced_motion='reduce', locale='fr-FR', service_workers='block')
        pg = ctx.new_page(); pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée'); return pg
    def ev(pg, js, arg=None): return pg.evaluate("async(a)=>{const m=await import('./js/app.js');" + js + "}", arg)
    SETUP = "await m.ensureSoiree(); const d=m.startDraftFromSoiree(); d.config=a[1]; d.mode=a[0]; if(a[1]==='teams') m.reshuffleTeams(); d.timer=a[2]??0; if(a[0]==='scolaire-cash') d.opts={'scolaire-cash':{classe:'prepa',filiere:'MPSI'}}; m.go('mode',{custom:true});"
    def lit(pg, name):  # boutons allumés du groupe : fond différent des voisins
        g = pg.get_by_role('group', name=name)
        bg = g.locator('button').evaluate_all("l=>l.map(e=>[e.innerText.trim(),getComputedStyle(e).backgroundColor,e.getAttribute('aria-pressed')])")
        on = [x for x in bg if x[2] == 'true']; off = {x[1] for x in bg if x[2] != 'true'}
        check(len(on) == 1, f'{name} : {len(on)} bouton(s) choisi(s)'); check(on and on[0][1] not in off, f'{name} : choix invisible {bg}')
        return on[0][0] if on else None
    def to_question(pg):
        for _ in range(20):
            n = ev(pg, 'return m.app.game.state.step.name;')
            if pg.locator('.overlay').count(): pg.wait_for_timeout(500); continue
            if n == 'question': return
            if n == 'handoff': pg.get_by_role('button', name=re.compile('Prêt')).first.click()
            elif n == 'aid': pg.locator('main button', has_text='Quatre choix').first.click()
            elif pg.get_by_role('button', name='Vote à main levée (sur cet écran)').count(): pg.get_by_role('button', name='Vote à main levée (sur cet écran)').click()
            elif pg.locator('[aria-label^="Vote de"]').count():
                for i in range(pg.locator('[aria-label^="Vote de"]').count()): pg.locator('[aria-label^="Vote de"]').nth(i).locator('button').first.click()
                pg.locator('.bottom button').first.click()
            else: pg.locator('.bottom button').first.click()
            pg.wait_for_timeout(500)
        errors.append('question non atteinte : ' + n + ' ' + pg.inner_text('#app')[:200])
    for config, width in (('solo', 320), ('teams', 390)):
        for mode, sec in MODES:
            pg = start(width); w = f'{mode} {config}'
            ev(pg, SETUP, [mode, config])
            check(lit(pg, 'Chrono par question') == 'Aucun', w + ' : « Aucun » au départ')
            pg.get_by_role('group', name='Chrono par question').get_by_role('button', name=f'{sec} s').click()
            check(lit(pg, 'Chrono par question') == f'{sec} s', w + ' : choix')
            check(f'chrono {sec} s' in pg.locator('details summary').first.inner_text(), w + ' : résumé')
            check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), w + ' : défilement horizontal')
            if mode == 'apero':
                pg.get_by_role('group', name='Chrono par question').scroll_into_view_if_needed(); pg.screenshot(path=f'{OUT}/reglage-{width}.png')
            pg.get_by_role('button', name='Jouer', exact=True).click()
            check(f'Chrono : {sec} s par question' in pg.inner_text('#app'), w + ' : rappel')
            if mode == 'apero': pg.screenshot(path=f'{OUT}/rappel-{width}.png', full_page=True)
            pg.get_by_role('button', name='C’est parti !').click(); pg.wait_for_timeout(200); to_question(pg)
            t = pg.locator('.timer'); check(t.count() == 1, w + ' : chrono absent')
            v0 = int(t.inner_text().split()[0]); pg.wait_for_timeout(2300); v1 = int(t.inner_text().split()[0])
            check(sec - 1 <= v0 <= sec and 2 <= v0 - v1 <= 3, w + f' : décompte {v0} → {v1}')
            if mode == 'apero':
                pg.screenshot(path=f'{OUT}/question-{width}.png')
                pg.get_by_role('button', name=re.compile('Pause')).first.click(); left = ev(pg, 'return m.app.game.ui.timer.remaining;'); pg.wait_for_timeout(1500)
                check(ev(pg, 'return m.app.game.ui.timer.remaining;') == left, 'pause : le temps défile'); check('Chrono figé' in pg.inner_text('#app'), 'pause : texte')
                pg.reload(); pg.wait_for_selector('text=Reprendre'); pg.get_by_role('button', name=re.compile('Reprendre')).first.click(); pg.wait_for_timeout(200)
                if pg.locator('.timer').count() == 0: pg.get_by_role('button', name=re.compile('Reprendre')).first.click()
                r = ev(pg, 'return m.app.game.ui.timer.remaining;'); check(left - 1500 < r <= left, f'reprise : {left} → {r}')
            turn = ev(pg, 'return m.app.game.state.step.turn;')
            if mode == 'apero' and config == 'solo':  # attente réelle, jusqu'au bout des 20 secondes
                for _ in range(100):
                    if ev(pg, 'return m.app.game.state.step.name;') != 'question': break
                    pg.wait_for_timeout(250)
            else: ev(pg, 'm.app.game.ui.timer.remaining=300; m.app.render();'); pg.wait_for_timeout(1000)
            s = ev(pg, 'const s=m.app.game.state; return [s.step.name, s.turns[a].correct ?? null];', turn)
            check(s[0] == ('judge' if mode == 'scolaire-cash' else 'correction') and s[1] is not True, w + f' : temps écoulé {s}')
            print(w, f'{v0} → {v1} s, puis', s[0], flush=True); pg.context.close()
    pg = start(390)
    ev(pg, SETUP, ['apero', 'solo', 90]); check(lit(pg, 'Chrono par question') == '30 s', '90 s de Scolaire en Apéro')
    ev(pg, SETUP, ['scolaire', 'solo', 20]); check(lit(pg, 'Chrono par question') == '30 s', '20 s d’Apéro en Scolaire')
    for m_ in ('duel', 'relais', 'scene'):
        ev(pg, SETUP, [m_, 'teams', 30]); check(pg.get_by_role('group', name='Chrono par question').count() == 0, m_ + ' : chrono proposé'); check('chrono 30' not in pg.locator('details summary').first.inner_text(), m_ + ' : résumé')
    ev(pg, SETUP, ['grandpari', 'solo']); lit(pg, 'Réflexion avant le signal')
    pg.get_by_role('button', name='Temps libre').click(); check(lit(pg, 'Réflexion avant le signal') == 'Temps libre', 'réflexion')
    pg.get_by_role('button', name='15 s').click()
    pg.get_by_role('button', name='Jouer', exact=True).click(); pg.get_by_role('button', name='C’est parti !').click()
    for _ in range(15):
        if pg.get_by_role('button', name='Valider les jokers').count(): break
        if pg.locator('.overlay').count(): pg.wait_for_timeout(500); continue
        if pg.get_by_role('button', name=re.compile('Une voix de plus')).count():
            pg.get_by_role('button', name=re.compile('Une voix de plus')).first.click()
        pg.locator('.bottom button').first.click(); pg.wait_for_timeout(300)
    g = pg.get_by_role('group', name=re.compile('^Joker de')).first; name = g.get_attribute('aria-label')
    check(lit(pg, name) == 'Non', 'joker : « Non »'); g.locator('button', has_text='Double').click(); check('Double' in (lit(pg, name) or ''), 'joker choisi')
    pg.screenshot(path=f'{OUT}/jokers.png')
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else '\n'.join(errors)); sys.exit(bool(errors))
