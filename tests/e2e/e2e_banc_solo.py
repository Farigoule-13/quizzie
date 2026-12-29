"""Banc de validation seul (v1.0.0-rc.3), sur PC (1280 px, clavier) puis sur téléphone (390 px, au doigt).
Réponse touchée → correction aussitôt ; « Valider » passe à la question suivante ; « À corriger » reste sur la
question ; sauvegarde et reprise après rechargement ; aucune erreur console ni défilement horizontal."""
import sys, re, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
OUT = '/tmp/shots-banc-solo'; os.makedirs(OUT, exist_ok=True)
errors = []
def log(m): print(m, flush=True)
def pos(page): return int(re.search(r'Question (\d+)/', page.inner_text('.banc-bar')).group(1))
def hs(page, w):
    v = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if v[0] > v[1] + 1: errors.append(f'défilement horizontal {w} {v}')

def run(p, width, mobile):
    ctx = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']).new_context(
        viewport={'width': width, 'height': 800 if mobile else 760}, is_mobile=mobile, has_touch=mobile, reduced_motion='reduce')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'[{width}] console: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'[{width}] pageerror: {e}'))
    page.goto(BASE + '?dev'); page.wait_for_selector('text=Banc de validation')
    page.get_by_role('button', name=re.compile('Commencer seul')).click()
    page.wait_for_selector('.banc-bar'); page.screenshot(path=f'{OUT}/{width}-1-question.png', full_page=True); hs(page, width)
    if pos(page) != 1: errors.append('départ ailleurs qu’à la question 1')
    # 1) réponse (clavier sur PC, doigt sur téléphone) → correction aussitôt
    if mobile: page.locator('.banc-choices button').nth(1).click()
    else: page.keyboard.press('2')
    page.wait_for_selector('.banc-verdict')
    t = page.inner_text('.banc-players')
    if 'juste' not in t and 'fausse' not in t: errors.append('réponse non enregistrée : ' + t)
    page.screenshot(path=f'{OUT}/{width}-2-correction.png', full_page=True); hs(page, width)
    # 2) Valider → question 2
    if mobile: page.locator('.banc-quick').get_by_role('button', name=re.compile('Valider')).click()
    else: page.keyboard.press('v')
    page.wait_for_function('() => /Question 2\\//.test(document.querySelector(".banc-bar").innerText)')
    if page.locator('.banc-verdict').count(): errors.append('question 2 déjà corrigée')
    # 3) « Je ne sais pas » puis À corriger → on reste sur la question 2
    page.get_by_role('button', name=re.compile('Je ne sais pas')).click()
    page.locator('.banc-verdicts').get_by_role('button', name=re.compile('À corriger')).click(); page.wait_for_timeout(300)
    if pos(page) != 2: errors.append('« À corriger » a changé de question')
    if 'Pas de réponse' not in page.inner_text('.banc-players'): errors.append('passe non affichée')
    page.locator('.banc-comment').fill('Date à vérifier'); page.wait_for_timeout(600)
    page.get_by_role('button', name=re.compile('Question suivante')).click(); page.wait_for_timeout(300)
    # 4) rechargement : reprise
    page.reload(); page.wait_for_selector('text=Reprendre')
    page.screenshot(path=f'{OUT}/{width}-3-reprise.png', full_page=True)
    txt = page.inner_text('main')
    if 'Seul' not in txt or '2/400' not in txt.replace(' ', ''):
        if '2/400' not in txt and 'Questions jugées' not in txt: errors.append('reprise : ' + txt[:200])
    page.get_by_role('button', name=re.compile('Reprendre')).click(); page.wait_for_selector('.banc-bar')
    if pos(page) != 3: errors.append(f'reprise à la question {pos(page)} (3 attendue)')
    page.get_by_role('button', name=re.compile('Liste des questions')).first.click() if page.get_by_role('button', name=re.compile('Liste des questions')).count() else page.locator('.banc-bar button[aria-label="Liste des questions"]').click()
    lst = page.inner_text('main')
    if '✅' not in lst or '⚠️' not in lst: errors.append('verdicts absents de la liste')
    log(f'{width} px : question 1 validée, question 2 « à corriger » avec commentaire, reprise à la question 3')
    ctx.browser.close()

with sync_playwright() as p:
    run(p, 1280, False)
    run(p, 390, True)
print('\n=== ' + ('AUCUNE ERREUR' if not errors else f'{len(errors)} ERREUR(S)') + ' ===')
for e in errors: print(' -', e)
sys.exit(1 if errors else 0)
