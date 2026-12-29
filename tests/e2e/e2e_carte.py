"""Thèmes à la carte (v1.0.0-rc.9), dans Chromium à 360 px : depuis l'accueil, recherche et choix de thèmes
(un thème transversal, une soirée à thème, une catégorie, un sous-thème trouvé par la recherche), façon « au hasard »,
puis une partie Apéro à 2 joueurs : chaque manche commence par la roue et toutes les questions doivent venir de la
sélection. Vérifie aussi « Tout mélanger » au Duel (via le réglage de thèmes), l'absence de défilement horizontal
et l'absence d'erreur JavaScript."""
import sys, re, os, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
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
ALLOWED = col('tx-volcans', tx) | col('col-chevaux', cats)
cat = next(c for c in cats['categories'] if c['id'] == 'sn-prehistoire')
ALLOWED |= {i for i, q in bank.items() if q['theme'] == cat['theme'] and q.get('sousTheme') in cat['sousThemes']}
ALLOWED |= {i for i, q in bank.items() if q.get('sousTheme') == 'Cryptographie'}
precis = json.load(open(os.path.join(ROOT, 'data/questions/groupes-precis.json'), encoding='utf-8'))
ALLOWED |= col('pr-nobel-de-la-paix-0', precis)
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
    search = page.locator('input[type=search]')
    search.fill('volcan'); page.wait_for_timeout(250)
    page.locator('.carte-sec .cat-chip:visible', has_text='Volcans et éruptions').first.click(); page.wait_for_timeout(150)
    page.locator('input[type=search]').fill('chevaux'); page.wait_for_timeout(250)
    page.locator('.carte-sec .cat-chip:visible', has_text='Chevaux').first.click(); page.wait_for_timeout(150)
    page.locator('input[type=search]').fill('prehistoire'); page.wait_for_timeout(250)
    page.locator('.carte-sec .cat-chip:visible', has_text=re.compile('Préhistoire')).first.click(); page.wait_for_timeout(150)
    page.locator('input[type=search]').fill('crypto'); page.wait_for_timeout(250)
    st = page.locator('.carte-sub .cat-chip:visible', has_text='Cryptographie')
    if not st.count(): errors.append('sous-thème Cryptographie introuvable par la recherche')
    else: st.first.click(); page.wait_for_timeout(150)
    # Classement précis (rc.11) : la catégorie se déplie d'un clic, le groupe se choisit d'un clic.
    page.locator('input[type=search]').fill(''); page.wait_for_timeout(200)
    page.locator('summary', has_text='Histoire et géographie').evaluate('s => { s.parentElement.open = true; }')
    page.get_by_role('button', name=re.compile('plus précis dans Nobel de la paix')).click(); page.wait_for_timeout(200)
    page.get_by_role('button', name=re.compile('^Nobel de la paix avant 1945')).click(); page.wait_for_timeout(200)
    no_hscroll(page, 'catégorie dépliée')
    sel = page.locator('main').inner_text()
    m = re.search(r'Ma sélection · (\d+) thèmes · (\d+) questions', sel)
    log(f'sélection : {m.group(0) if m else "?"}')
    if not m or m.group(1) != '5': errors.append(f'sélection attendue : 5 thèmes ({m.group(0) if m else sel[:200]})')
    click(page, re.compile('Un thème au hasard à chaque manche'))
    page.locator('input[type=search]').fill(''); page.wait_for_timeout(150)
    click(page, re.compile('Jouer ces thèmes'))
    page.wait_for_selector('text=Qui joue ?')
    page.evaluate("""async()=>{const m=await import('./js/app.js'); const d=m.app.draft; d.config='solo'; d.people=d.people.slice(0,2); d.mode='apero'; d.opts={apero:{length:12}}; m.go('mode');}""")
    page.wait_for_selector('text=Thèmes à la carte :')
    if 'Volcans' not in page.locator('.carte-active').inner_text(): errors.append('résumé de la sélection absent de « Quel jeu ? »')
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
            if not ids & ALLOWED: bad.append(q)
            page.locator('.choice').first.click(); page.wait_for_timeout(350); continue
        if has(page, 'Au suivant'): click(page, 'Au suivant'); continue
        if has(page, re.compile('Revanche')): break
        if has(page, re.compile('départage|Départage|Lancer le départage', re.I)): click(page, re.compile('départage', re.I)); continue
        errors.append(f'écran inattendu : {t[:200]}'); break
    log(f'roues : {rolls} · questions : {asked} · hors sélection : {len(bad)}')
    if rolls != 3: errors.append(f'3 manches au hasard attendues, {rolls} roue(s)')
    if bad: errors.append(f'questions hors sélection : {bad[:3]}')
    # Tout mélanger au Duel : le réglage de thèmes de la partie ne garde que la sélection.
    r = page.evaluate("""async()=>{const m=await import('./js/app.js'); const d=m.app.draft; d.pick={how:'vote',keys:['col:tx-volcans']}; d.mode='duel';
      const off=m.draftThemesOff(d); const ids=m.themeOffIds(off); return {off, n: m.app.bank.qcm.filter(q=>!ids.includes(q.id)).length};}""")
    log(f'Duel : réglage {r["off"]} · {r["n"]} QCM jouables')
    if r['off'] != ['col:tx-volcans'] or not (20 < r['n'] < 200): errors.append(f'Duel « tout mélangé » inattendu : {r}')
    browser.close()

print('\n'.join(errors) if errors else 'OK : Thèmes à la carte sans erreur')
sys.exit(1 if errors else 0)
