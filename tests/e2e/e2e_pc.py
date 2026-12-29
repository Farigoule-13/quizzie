"""Affichage PC (v1.0.0-rc.23), dans Chromium : le bouton 🖥, la mise en colonnes, les scores toujours visibles et le clavier.
1. Téléphone (360 px) : aucun bouton, aucun changement. Réglage PC forcé à 360 px : mêmes éléments, dans le même ordre.
2. PC : bascule, mémorisation après rechargement, bascule en pleine question (chrono et réponse écrite conservés).
3. Partie de Prise de risque jouée au clavier jusqu'au podium, avec contrôle des points.
4. Tous les modes à un écran, à 900, 1366 et 1920 px : ni défilement horizontal, ni erreur, une seule liste de scores.
Usage : python3 e2e_pc.py [URL]. Captures dans /tmp/shots-pc."""
import sys, re, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
OUT = '/tmp/shots-pc'; os.makedirs(OUT, exist_ok=True)
errors = []
START = """async([mode,cfg,n,opts])=>{const m=await import('./js/app.js');await m.newEvening();const d=m.app.draft;d.config=cfg;
 while(d.people.length<n)d.people.push({...d.people[0],id:'x'+d.people.length});d.people=d.people.slice(0,n);d.mode=mode;Object.assign(d,opts);
 if(cfg==='teams')m.reshuffleTeams();m.go('mode')}"""
STATE = "async()=>{const m=await import('./js/app.js');const g=m.app.game;return g?{step:g.state.step.name,events:g.events.length,timer:g.ui.timer?.remaining??null}:null}"
def check(ok, msg):
    if not ok: errors.append(msg)
def watch(pg):
    pg.on('pageerror', lambda e: errors.append(f'pageerror: {e}')); pg.on('console', lambda m: errors.append(f'console: {m.text}') if m.type == 'error' else None)
def no_hscroll(pg, where):
    w = pg.evaluate('[document.documentElement.scrollWidth, innerWidth]'); check(w[0] <= w[1], f'défilement horizontal ({where}) {w}')
def home(pg): pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée')
def play(pg, mode, cfg, n, opts={}):
    pg.evaluate(START, [mode, cfg, n, opts]); pg.wait_for_timeout(150)
    pg.get_by_role('button', name='Jouer', exact=True).click(); pg.wait_for_timeout(150)
    pg.get_by_role('button', name=re.compile('C’est parti')).click(); pg.wait_for_timeout(250)
def advance(pg):
    """Une action, au clavier quand c'est possible."""
    inp = pg.locator('.cash-input')
    if pg.locator('.overlay .btn').count(): pg.locator('.overlay .btn').first.click()
    elif pg.locator('.overlay').count(): pg.wait_for_timeout(400)
    elif inp.count(): inp.fill('Zanzibar'); inp.press('Enter')
    elif pg.locator('.choices button.choice').count(): pg.keyboard.press('1')
    elif pg.locator('button.choice').count(): pg.locator('button.choice').nth(1).click()
    elif pg.locator('.bottom .btn-primary:not(:disabled)[aria-label*="Entrée"]').count(): pg.locator('.bottom .btn-primary').press('Enter')
    elif pg.locator('.bottom .btn-primary:not(:disabled)').count(): pg.keyboard.press('Enter')
    elif pg.locator('[role=group][aria-label^="Réponse de"]').count():
        g = pg.locator('[role=group][aria-label^="Réponse de"]')
        for k in range(g.count()): g.nth(k).locator('button').nth(k % 4).click()
    else:
        b = pg.locator('main button:not(:disabled):not(.iconbtn)')
        if b.count(): b.first.click()

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    new = lambda w, h, **k: br.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', reduced_motion='reduce', **k).new_page()
    # 1. Téléphone
    pg = new(360, 780, has_touch=True, is_mobile=True); watch(pg); home(pg)
    check(pg.locator('.pc-switch:visible').count() == 0, 'bouton PC visible sur téléphone')
    play(pg, 'apero', 'solo', 2); pg.get_by_role('button', name='Valider le vote').click(); pg.wait_for_timeout(1600)
    pg.get_by_role('button', name='Prêts !').click(); pg.wait_for_timeout(200)
    check(pg.locator('.pc-frame').count() == 0, 'écran téléphone modifié')
    rects = "() => [...document.querySelectorAll('.gamebar, .question-text, .choice, .q-context')].map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; })"
    before = pg.evaluate(rects)
    pg.evaluate("async()=>{const m=await import('./js/ui/desktop.js');await m.setDisplay('pc')}"); pg.wait_for_timeout(250)
    check(pg.evaluate(rects) == before, 'réglage PC sur téléphone : la mise en page change')
    no_hscroll(pg, 'réglage PC à 360 px'); pg.screenshot(path=f'{OUT}/360-reglage-pc.png')
    # 2. Bascule
    pg = new(1366, 768); watch(pg); home(pg)
    check(pg.locator('.pc-switch').inner_text() == '🖥 Vue PC', 'libellé du bouton')
    pg.get_by_role('button', name='Passer à la vue PC').click(); pg.wait_for_timeout(200)
    L, R = pg.locator('.pc-left').bounding_box(), pg.locator('.pc-right').bounding_box()
    check(L['x'] + L['width'] <= R['x'], 'accueil : pas de colonnes'); pg.screenshot(path=f'{OUT}/accueil.png')
    pg.reload(); pg.wait_for_selector('text=Nouvelle soirée'); check(pg.locator('html.pc').count() == 1, 'réglage non mémorisé')
    pg.get_by_role('button', name='Réglages et données').click(); no_hscroll(pg, 'réglages')
    check(pg.locator('[aria-label=Affichage] [aria-pressed=true]').inner_text() == '🖥 PC', 'réglage non coché')
    play(pg, 'apero', 'solo', 2, {'timer': 30}); pg.get_by_role('button', name='Valider le vote').click(); pg.wait_for_timeout(1600)
    pg.keyboard.press('Enter'); pg.wait_for_timeout(1500)
    a = pg.evaluate(STATE); pg.get_by_role('button', name='Revenir à la vue téléphone').click(); pg.wait_for_timeout(200)
    b = pg.evaluate(STATE); check(pg.locator('.pc-frame').count() == 0, 'retour téléphone'); check(a['step'] == b['step'] == 'question' and a['events'] == b['events'], 'la bascule a changé la partie')
    check(b['timer'] <= a['timer'] and a['timer'] - b['timer'] < 1500, f'chrono perturbé {a} {b}')
    pg.get_by_role('button', name='Passer à la vue PC').click(); pg.wait_for_timeout(200)
    pg.keyboard.press('p'); pg.wait_for_timeout(150); check(pg.locator('text=⏸ PAUSE').count() == 1, 'touche P'); check(pg.locator('.pc-side').count() == 0, 'scores en pause')
    pg.keyboard.press('1'); pg.wait_for_timeout(100); check(pg.locator('text=⏸ PAUSE').count() == 1, 'touche 1 active en pause')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(150); check(pg.locator('.choices').count() == 1, 'Entrée ne reprend pas')
    q, c = pg.locator('.question-text').bounding_box(), pg.locator('.choices').bounding_box(); check(q['x'] + q['width'] <= c['x'], 'question et réponses superposées')
    n = pg.evaluate(STATE)['events']; pg.keyboard.press('3'); pg.keyboard.press('3'); pg.keyboard.press('4'); pg.wait_for_timeout(500)
    check(pg.evaluate(STATE)['events'] == n + 1, 'double réponse au clavier')
    # Réponse écrite conservée par la bascule
    play(pg, 'roulette', 'solo', 2)
    for _ in range(60):
        if pg.locator('.cash-input').count(): break
        advance(pg); pg.wait_for_timeout(330)
    pg.locator('.cash-input').fill('p1 et 2'); check(pg.locator('.cash-input').input_value() == 'p1 et 2', 'raccourcis actifs pendant la saisie')
    pg.locator('.cash-input').press('p'); check(pg.locator('text=⏸ PAUSE').count() == 0, 'P en saisie met en pause')
    pg.locator('.pc-switch').click(); pg.wait_for_timeout(200); check(pg.locator('.cash-input').input_value() == 'p1 et 2p', 'réponse écrite perdue'); pg.locator('.pc-switch').click()
    # 3. Partie complète au clavier
    play(pg, 'risque', 'teams', 6); keys = 0
    for _ in range(500):
        if pg.locator('.podium').count(): break
        if pg.locator('.judge, .btn-ok').count(): pg.locator('.btn-ok').first.click()
        else: advance(pg)
        pg.wait_for_timeout(330 if pg.locator('.locked').count() or pg.locator('.overlay').count() else 60)
    check(pg.locator('.podium').count() == 1, 'partie non terminée'); no_hscroll(pg, 'podium'); pg.screenshot(path=f'{OUT}/podium.png')
    ok = pg.evaluate("async()=>{const m=await import('./js/app.js');const s=m.app.game.state;return [m.scoresAny(s).join(), [...document.querySelectorAll('.scores .pts')].map(e=>e.textContent).sort().join()]}")
    check(sorted(ok[0].split(',')) == ok[1].split(','), f'scores affichés {ok}'); print('partie au clavier :', ok[0])
    # 4. Tous les modes
    for W, H in ((900, 700), (1366, 768), (1920, 1080)):
        pg = new(W, H, color_scheme='dark'); watch(pg); home(pg); pg.get_by_role('button', name='Passer à la vue PC').click()
        for mode, cfg, n in (('grandpari', 'teams', 12), ('relais', 'solo', 3), ('roulette', 'solo', 12), ('duel', 'solo', 2), ('fauteuil', 'solo', 4), ('scolaire', 'solo', 1)):
            play(pg, mode, cfg, n, {'think': 0}); seen = set()
            for _ in range(45):
                st = pg.evaluate(STATE)['step']; no_hscroll(pg, f'{mode} {st} {W}')
                if pg.locator('.scores[aria-label=Classement]:visible').count() > 1: errors.append(f'scores en double : {mode} {st}')
                if st not in seen: seen.add(st); pg.screenshot(path=f'{OUT}/{W}-{mode}-{st}.png')
                if st == 'podium': break
                advance(pg); pg.wait_for_timeout(330)
            print(W, mode, len(seen), 'étapes')
        for sc in ('settings', 'rules', 'credits', 'questions', 'stats', 'categories', 'carte', 'players', 'teams', 'mode', 'join', 'dev'):
            pg.evaluate("async(s)=>{const m=await import('./js/app.js');m.startDraftFromSoiree();if(s==='teams'){m.app.draft.config='teams';m.reshuffleTeams()}m.app.carte=null;m.go(s,{back:'home'})}", sc); pg.wait_for_timeout(120); no_hscroll(pg, f'{sc} {W}')
            if pg.locator('text=Oups').count(): errors.append(f'écran {sc}')
            pg.screenshot(path=f'{OUT}/{W}-ecran-{sc}.png')
    br.close()
for e in dict.fromkeys(errors): print('ERREUR', e)
print('=== AUCUNE ERREUR ===' if not errors else f'=== {len(errors)} ERREURS ==='); sys.exit(bool(errors))
