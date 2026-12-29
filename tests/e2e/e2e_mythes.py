"""Mythologies et religions (v1.0.0-rc.12), dans Chromium à 360 px : choix de deux thèmes en phrases et de deux catégories
nouvelles dans les Thèmes à la carte, puis une partie Apéro à 2 joueurs où chaque question doit venir de la sélection.
Vérifie aussi l'absence de défilement horizontal et d'erreur JavaScript. Captures dans /tmp/shots-mythes."""
import sys, re, os, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = '/tmp/shots-mythes'; os.makedirs(OUT, exist_ok=True)
errors = []
def log(m): print(m, flush=True)
def has(page, name): return page.get_by_role('button', name=name).count() > 0
def click(page, name): page.get_by_role('button', name=name).first.click(); page.wait_for_timeout(120)
def no_hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')

idx = json.load(open(os.path.join(ROOT, 'data/questions/index.json'), encoding='utf-8'))
bank = {q['id']: q for p in idx['paquets'] for q in json.load(open(os.path.join(ROOT, 'data/questions', p['fichier']), encoding='utf-8'))['questions']}
tx = json.load(open(os.path.join(ROOT, 'data/questions/themes-transversaux.json'), encoding='utf-8'))
cats = json.load(open(os.path.join(ROOT, 'data/questions/categories.json'), encoding='utf-8'))
col = lambda cid, src: set(next(c for c in src['collections'] if c['id'] == cid)['questions'])
ALLOWED = col('tx-d-dieux-cinema', tx) | col('tx-c-chatiment-divin', tx)
for cid in ('cg-myth-nord', 'cg-spiritualites-asie'):
    cat = next(c for c in cats['categories'] if c['id'] == cid)
    ALLOWED |= {i for i, cs in cats['secondaires'].items() if cid in cs}  # catégories secondaires
    ALLOWED |= {i for i, q in bank.items() if q['theme'] == cat['theme'] and q.get('sousTheme') in cat['sousThemes']}
by_text = {}
for i, q in bank.items():
    if q['type'] == 'qcm': by_text.setdefault(q['question'], set()).add(i)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 360, 'height': 780}, has_touch=True, is_mobile=True, locale='fr-FR', reduced_motion='reduce')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'console: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.goto(BASE); page.wait_for_selector('text=Nouvelle soirée')
    click(page, '🎯 Thèmes à la carte'); page.wait_for_selector('text=Comment jouer ces thèmes')
    no_hscroll(page, 'thèmes à la carte')
    for word, label in (('font leur', 'Les dieux font leur cinéma'), ('châtiment', 'Châtiment divin'), ('nordiques, celtes', 'Mythes nordiques, celtes et slaves'), ('spiritualités', 'Spiritualités d’Asie')):
        page.locator('input[type=search]').fill(word); page.wait_for_timeout(250)
        chip = page.locator('.carte-sec .cat-chip:visible', has_text=label)
        if not chip.count(): errors.append(f'introuvable par la recherche : {label}'); continue
        chip.first.click(); page.wait_for_timeout(150)
    page.locator('input[type=search]').fill(''); page.wait_for_timeout(200)
    page.screenshot(path=f'{OUT}/selection.png')
    m = re.search(r'Ma sélection · (\d+) thèmes · (\d+) questions', page.locator('main').inner_text())
    log(f'sélection : {m.group(0) if m else "?"}')
    if not m or m.group(1) != '4': errors.append('sélection attendue : 4 thèmes')
    click(page, re.compile('Un thème au hasard à chaque manche'))
    page.locator('input[type=search]').fill(''); page.wait_for_timeout(150)
    click(page, re.compile('Jouer ces thèmes'))
    page.wait_for_selector('text=Qui joue ?')
    page.evaluate("""async()=>{const m=await import('./js/app.js'); const d=m.app.draft; d.config='solo'; d.people=d.people.slice(0,2); d.mode='apero'; d.opts={apero:{length:12}}; m.go('mode');}""")
    page.wait_for_selector('text=Thèmes à la carte :')
    click(page, 'Jouer'); page.wait_for_selector('text=C’est parti')
    click(page, re.compile('C’est parti'))
    rolls, asked, bad = 0, 0, []
    for _ in range(200):
        t = page.locator('main').inner_text()
        if has(page, '🎲 Lancer la roue'):
            rolls += 1; click(page, '🎲 Lancer la roue'); page.wait_for_timeout(1300); continue
        if has(page, 'Prêts !'): click(page, 'Prêts !'); continue
        if page.locator('.choice').count():
            q = page.locator('.question-text').inner_text()
            ids = by_text.get(q, set()); asked += 1
            if asked in (1, 5): page.screenshot(path=f'{OUT}/question-{asked}.png')
            no_hscroll(page, q)
            if not ids & ALLOWED: bad.append(q)
            page.locator('.choice').first.click(); page.wait_for_timeout(350); continue
        if has(page, 'Au suivant'): click(page, 'Au suivant'); continue
        if has(page, re.compile('Revanche')): break
        if has(page, re.compile('départage|Départage|Lancer le départage', re.I)): click(page, re.compile('départage', re.I)); continue
        errors.append(f'écran inattendu : {t[:200]}'); break
    log(f'roues : {rolls} · questions : {asked} · hors sélection : {len(bad)}')
    if rolls != 3: errors.append(f'3 manches au hasard attendues, {rolls} roue(s)')
    if bad: errors.append(f'questions hors sélection : {bad[:3]}')
    if asked < 12: errors.append(f'12 questions attendues, {asked}')
    browser.close()

print('\n'.join(errors) if errors else 'OK : mythologies et religions sans erreur')
sys.exit(1 if errors else 0)
