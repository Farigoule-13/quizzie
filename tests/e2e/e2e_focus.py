"""Partie ciblée (v1.0.0-rc.7), dans Chromium à 360 px : choix de sous-thèmes par la recherche et par les rubriques,
résumé dans l'écran Catégories, puis une partie Apéro à un joueur où chaque question doit venir des sous-thèmes
choisis (Cryptographie, dont la catégorie est éteinte par le préréglage grand public, et Rois et reines de France).
Vérifie aussi qu'un préréglage annule la partie ciblée et que l'écran n'a pas de défilement horizontal."""
import sys, re, os, json, unicodedata
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = '/tmp/shots-focus'; os.makedirs(OUT, exist_ok=True)
errors = []
def log(m): print(m, flush=True)
def has(page, name): return page.get_by_role('button', name=name).count() > 0
def click(page, name): page.get_by_role('button', name=name).first.click()
def no_hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')

idx = json.load(open(os.path.join(ROOT, 'data/questions/index.json'), encoding='utf-8'))
bank = [q for p in idx['paquets'] for q in json.load(open(os.path.join(ROOT, 'data/questions', p['fichier']), encoding='utf-8'))['questions']]
cats = json.load(open(os.path.join(ROOT, 'data/questions/categories.json'), encoding='utf-8'))
roi = next(st for c in cats['categories'] for st in c['sousThemes'] if st.startswith('Rois et reines de France'))
WANT = {'Cryptographie', roi}
ok_texts = {q['question'] for q in bank if q.get('sousTheme') in WANT and q['type'] == 'qcm'}
log(f'sous-thèmes ciblés : {sorted(WANT)} · {len(ok_texts)} QCM')

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 360, 'height': 780}, has_touch=True, is_mobile=True, locale='fr-FR', reduced_motion='reduce')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'console: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.goto(BASE); page.wait_for_selector('text=Nouvelle soirée')
    page.evaluate("import('./js/app.js').then(m=>m.go('categories',{back:'home'}))"); page.wait_for_selector('text=En un geste')
    click(page, re.compile('Soirée grand public'))  # éteint les sciences pointues
    click(page, re.compile('Choisir des sous-thèmes')); page.wait_for_selector('text=Rechercher un sous-thème')
    no_hscroll(page, 'partie ciblée')
    page.locator('input[type=search]').fill('crypto'); page.wait_for_timeout(200)
    vis = [b.inner_text() for b in page.locator('.focus-screen .cat-chip:visible').all()]
    # La recherche porte aussi sur le libellé de la catégorie (« Réseaux, crypto et histoire de l’informatique »).
    if not any(v.startswith('Cryptographie') for v in vis) or len(vis) > 6: errors.append(f'recherche « crypto » : {vis[:8]}')
    page.screenshot(path=f'{OUT}/recherche.png', full_page=False)
    page.get_by_role('button', name=re.compile('^Cryptographie,')).click(); page.wait_for_timeout(200)
    page.locator('input[type=search]').fill(''); page.wait_for_timeout(200)
    page.locator('summary', has_text='Histoire').first.click()
    page.get_by_role('button', name=re.compile('^' + re.escape(roi) + ',')).first.click(); page.wait_for_timeout(200)
    bar = page.locator('.focus-bar').inner_text()
    if '2 sous-thèmes' not in bar: errors.append(f'barre du bas : {bar}')
    page.screenshot(path=f'{OUT}/choix.png', full_page=False)
    click(page, '✓ Terminé'); page.wait_for_selector('text=En un geste')
    t = page.inner_text('#app')
    if 'Seules les questions de ces 2 sous-thèmes' not in t: errors.append('résumé de la partie ciblée absent')
    page.screenshot(path=f'{OUT}/categories.png', full_page=False)
    # Un préréglage annule la partie ciblée, puis on la recompose depuis l'écran dédié.
    click(page, re.compile('Soirée grand public')); page.wait_for_timeout(400)
    if 'Seules les questions de' in page.inner_text('#app'): errors.append('le préréglage n’annule pas la partie ciblée')
    click(page, re.compile('Choisir des sous-thèmes')); page.locator('input[type=search]').fill('crypto')
    page.get_by_role('button', name=re.compile('^Cryptographie,')).click()
    page.wait_for_timeout(400); page.locator('input[type=search]').fill('reines'); page.wait_for_timeout(300)
    try: page.get_by_role('button', name=re.compile('^' + re.escape(roi) + ',')).first.click(timeout=5000)
    except Exception: page.screenshot(path=f'{OUT}/echec-reines.png', full_page=True); raise
    click(page, '✓ Terminé'); page.wait_for_selector('text=En un geste'); click(page, '✓ Terminé')
    # Partie Apéro à un joueur
    try: page.wait_for_selector('text=Nouvelle soirée', timeout=8000)
    except Exception: page.screenshot(path=f'{OUT}/echec.png'); raise
    (None); click(page, re.compile('Nouvelle soirée')); page.wait_for_selector('text=Qui joue')
    click(page, re.compile('Chacun pour soi'))
    while page.locator('.names input').count() > 1: click(page, 'Joueurs : un de moins')
    page.locator('.names input').first.fill('Léa'); click(page, 'Choisir le jeu'); page.wait_for_selector('text=Quel jeu ?')
    page.get_by_role('button', name=re.compile('APÉRO')).first.click()
    if 'Partie ciblée' not in page.inner_text('#app'): errors.append('résumé « Partie ciblée » absent avant le lancement')
    click(page, 'Jouer')
    seen = 0; votes = 0
    for step in range(400):
        page.wait_for_timeout(60)
        if has(page, 'Revanche'): break
        if has(page, 'C’est parti !'): click(page, 'C’est parti !'); continue
        if has(page, re.compile('Réduire|Jouer quand même|Lancer quand même')):
            log('le jeu propose d’ajuster la partie (stock) : ' + page.inner_text('#app')[:160].replace('\n', ' '))
            page.locator('.dialog button').first.click(); continue
        if has(page, 'Prêts !'): click(page, 'Prêts !'); continue
        if has(page, 'Valider le vote'):
            if votes == 0:
                t = page.inner_text('#app'); page.screenshot(path=f'{OUT}/vote.png', full_page=True)
                log('thèmes proposés : ' + ', '.join(re.findall(r'\d · ([^\n]+)', t)))
            votes += 1
            page.get_by_role('button', name=re.compile('Une voix de plus')).nth(votes % 2).click()
            click(page, 'Valider le vote'); page.wait_for_timeout(300); page.locator('.overlay').wait_for(state='detached', timeout=8000); continue
        choices = page.locator('button.choice')
        if choices.count() and 'Réponse 1' in (choices.first.text_content() or ''):
            txt = page.inner_text('#app')
            if not any(q in txt for q in ok_texts): errors.append('question hors partie ciblée : ' + txt[:160].replace('\n', ' '))
            seen += 1; choices.nth(step % choices.count()).click(); page.wait_for_timeout(300); continue
        if has(page, 'Au suivant'): click(page, 'Au suivant'); continue
        if has(page, 'Lancer le départage'): click(page, 'Lancer le départage'); continue
        raise RuntimeError('écran inattendu : ' + page.inner_text('#app')[:300])
    log(f'Apéro ciblé terminé : {seen} questions, toutes vérifiées')
    if seen < 5: errors.append(f'trop peu de questions vues ({seen})')
    ctx.close(); browser.close()

print('\n=== ' + ('AUCUNE ERREUR' if not errors else f'{len(errors)} ERREUR(S)') + ' ===')
for e in errors[:30]: print(' -', e)
sys.exit(1 if errors else 0)
