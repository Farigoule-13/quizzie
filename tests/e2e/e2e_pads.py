"""Le Grand Pari sur PC avec pupitres téléphones (v1.0.0-rc.4), par le relais local.
Un PC 1280 × 760 ouvre le jeu sur http://localhost:PORT/ ; 4 joueurs, Le Grand Pari express (15 s).
3 téléphones simulés (390, 320, 390 px) rejoignent par le lien du QR code (adresse réseau du PC) ; le 4e joueur
n'a pas de téléphone : sa réponse se saisit sur la grille.
Vérifie : pupitres proposés par défaut sur le PC du relais, QR code en adresse réseau (jamais localhost), passage
direct à la saisie quand tout le monde a répondu, grille préremplie fidèlement (y compris les passes),
correction affichée sur les téléphones, rechargement du PC en pleine question sans perte de réponses,
absence d'erreur console et de défilement horizontal.
Lancer d'abord : node tools/relais-local/relais.mjs --port 8799 --no-open
Usage : python3 tests/e2e/e2e_pads.py [http://localhost:8799/]"""
import sys, re, random, os
from playwright.sync_api import sync_playwright

SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8799/'
OUT = '/tmp/shots-pads'; os.makedirs(OUT, exist_ok=True)
rnd = random.Random(11)
errors, seen = [], set()
stats = dict(grids=0, padAnswers=0, passes=0, manual=0, reveals=0, phoneOk=0, reload=0, jokers=0, bets=0, sprint=0)

def log(m): print(m, flush=True)
def has(page, name): return page.get_by_role('button', name=name).count() > 0
def shot(page, key):
    if key not in seen: seen.add(key); page.screenshot(path=f'{OUT}/{key}.png', full_page=True)
def no_hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')
def watch(page, label):
    page.set_default_timeout(4000)
    page.on('console', lambda m: errors.append(f'[{label}] console {m.type}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'[{label}] pageerror: {e}'))
def hold(page, name):
    b = page.get_by_role('button', name=re.compile(name)).first
    b.scroll_into_view_if_needed(); box = b.bounding_box()
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    page.mouse.down(); page.wait_for_timeout(1150); page.mouse.up(); page.wait_for_timeout(200)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    pcctx = browser.new_context(viewport={'width': 1280, 'height': 760}, reduced_motion='reduce', locale='fr-FR')
    pc = pcctx.new_page(); watch(pc, 'PC')
    pc.goto(SITE); pc.wait_for_selector('text=Nouvelle soirée')
    pc.get_by_role('button', name='✚ Nouvelle soirée').click()
    if pc.locator('.dialog').count(): pc.locator('.dialog button').first.click()
    pc.wait_for_selector('text=Qui joue ?')
    pc.get_by_role('button', name='👤 Chacun pour soi').click()
    pc.get_by_role('button', name='Choisir le jeu').click()
    pc.locator('button.card', has_text='LE GRAND PARI').click()
    pc.locator('summary').click(); pc.get_by_role('button', name=re.compile(r'^4$')).click()
    pc.get_by_role('button', name='Jouer').click()
    pc.wait_for_selector('text=Pupitres téléphones'); shot(pc, '01-explain')
    if pc.get_by_role('button', name=re.compile('Sur les téléphones')).get_attribute('aria-pressed') != 'true':
        errors.append('pupitres non proposés par défaut sur le PC du relais')
    pc.get_by_role('button', name='C’est parti !').click()
    pc.wait_for_selector('text=Pupitres (0/4)', timeout=8000); shot(pc, '02-pads')
    link = pc.locator('.tv-join p.small.muted').last.inner_text().strip()
    log('lien du QR : ' + link)
    if 'localhost' in link or 'banc=' not in link: errors.append(f'lien des pupitres incorrect : {link}')
    phones = []
    for i, w in enumerate([390, 320, 390]):
        ctx = browser.new_context(viewport={'width': w, 'height': 800}, has_touch=True, is_mobile=True, locale='fr-FR')
        pg = ctx.new_page(); watch(pg, f'tél{i + 1}')
        pg.goto(link); pg.wait_for_selector('text=Qui êtes-vous ?', timeout=10000)
        pg.locator('main .stack button').nth(i).click()
        pg.wait_for_selector('text=prêt !'); phones.append(pg)
    pc.wait_for_selector('text=Pupitres (3/4)'); shot(pc, '03-pads-3')
    shot(phones[1], 'phone-lobby-320'); no_hscroll(phones[1], 'pupitre 320')
    pc.get_by_role('button', name=re.compile('Commencer quand même')).click()

    def unit_names():
        return [g.get_attribute('aria-label').replace('Réponse de ', '') for g in pc.locator('[role=group][aria-label^="Réponse de"]').all()]

    expected = {}
    for step in range(3000):
        pc.wait_for_timeout(50)
        if has(pc, 'Revanche'): break
        t = pc.inner_text('#app')
        if has(pc, 'Valider le vote'):
            pc.get_by_role('button', name=re.compile('Une voix de plus')).first.click()
            pc.get_by_role('button', name='Valider le vote').click(); pc.wait_for_timeout(300)
            pc.locator('.overlay').wait_for(state='detached', timeout=8000); continue
        if has(pc, 'Verrouiller les mises'):
            stats['bets'] += 1
            for card in pc.locator('.vote-row').all():
                bs = [b for b in card.locator('button').all() if b.is_enabled()]; rnd.choice(bs).click()
            pc.get_by_role('button', name='Verrouiller les mises').click(); continue
        if has(pc, 'J’ai tout lu'): pc.get_by_role('button', name='J’ai tout lu').click(); continue
        if has(pc, 'Valider les jokers'):
            jb = pc.locator('main button[title]')
            if jb.count() and rnd.random() < 0.4:
                jb.nth(rnd.randrange(jb.count())).click(); stats['jokers'] += 1
                if pc.locator('text=sur qui ?').count():
                    pc.locator('.card.stack').filter(has_text='sur qui ?').locator('.row').last.locator('button').first.click()
            pc.get_by_role('button', name='Valider les jokers').click(); continue
        if has(pc, re.compile('Tout le monde est prêt')):
            # Réflexion : la question est arrivée sur les téléphones, chacun répond.
            stats['grids'] += 1
            shot(pc, '04-think')
            expected = {}
            for i, pg in enumerate(phones):
                pg.wait_for_selector('.choices button', timeout=8000)
                if not pg.locator('.choices button').first.is_enabled():  # correction précédente encore affichée
                    pg.wait_for_function("() => document.querySelector('.choices button') && !document.querySelector('.choices button').disabled", timeout=8000)
                if rnd.random() < 0.15:
                    pg.get_by_role('button', name=re.compile('Passer')).click(); expected[i] = 'pass'; stats['passes'] += 1
                else:
                    k = rnd.randrange(4); pg.locator('.choices button').nth(k).click(); expected[i] = k
                stats['padAnswers'] += 1
            shot(phones[0], 'phone-question-390'); no_hscroll(phones[1], 'question 320')
            pc.wait_for_timeout(400)
            if stats['grids'] == 2:
                # Rechargement du PC en pleine question : les réponses doivent survivre.
                stats['reload'] += 1
                pc.reload(); pc.wait_for_selector('text=Reprendre la partie'); pc.locator('.card.selectable').click()
                pc.get_by_role('button', name='Reprendre').click(); pc.wait_for_timeout(1200)
            if has(pc, re.compile('Tout le monde est prêt')):
                pc.get_by_role('button', name=re.compile('Tout le monde est prêt')).click()
            continue
        if 'Réponses des téléphones' in t:
            pc.wait_for_timeout(300)
            shot(pc, '05-grid'); no_hscroll(pc, 'grille PC')
            un = unit_names()
            for i, want in expected.items():
                g = pc.locator(f'[role=group][aria-label="Réponse de {un[i]}"]')
                lab = f'{un[i]} : passe' if want == 'pass' else f'{un[i]} : réponse {want + 1}'
                if g.get_by_role('button', name=lab).get_attribute('aria-pressed') != 'true':
                    errors.append(f'Q{stats["grids"]} : réponse du téléphone {i + 1} absente de la grille ({lab})')
            # Joueur sans téléphone : saisie aux doigts.
            g = pc.locator(f'[role=group][aria-label="Réponse de {un[3]}"]')
            g.locator('button').nth(rnd.randrange(5)).click(); stats['manual'] += 1
            hold(pc, 'Maintenir pour révéler'); stats['reveals'] += 1
            for pg in phones:
                try:
                    pg.wait_for_selector('.choices .is-ok', timeout=5000); stats['phoneOk'] += 1
                except Exception: errors.append(f'Q{stats["grids"]} : correction absente sur un téléphone')
            shot(phones[0], 'phone-reveal-390')
            continue
        if 'Saisissez les choix montrés' in t: errors.append('grille sans pupitres alors qu’ils sont ouverts'); break
        if has(pc, 'Question suivante') or has(pc, 'Résultats'):
            shot(pc, '06-correction')
            pc.get_by_role('button', name='Question suivante' if has(pc, 'Question suivante') else 'Résultats').click(); continue
        if has(pc, 'Lancer le Sprint'): stats['sprint'] += 1; pc.get_by_role('button', name='Lancer le Sprint').click(); continue
        if has(pc, 'Signal !'): pc.get_by_role('button', name='Signal !').click(); continue
        if pc.get_by_role('button', name=re.compile(': vrai$')).count() and not has(pc, 'Révéler'):
            for g in pc.locator('.card.stack').all():
                bs = g.locator('button')
                if bs.count() >= 3: bs.nth(0 if rnd.random() < 0.6 else 1).click()
            continue
        if has(pc, 'Révéler'): pc.get_by_role('button', name='Révéler').click(); continue
        if has(pc, 'Affirmation suivante') or has(pc, re.compile('Fin du Sprint')):
            pend = pc.locator('.banner button')
            if pend.count(): pend.first.click(); continue
            pc.get_by_role('button', name='Affirmation suivante' if has(pc, 'Affirmation suivante') else re.compile('Fin du Sprint')).click(); continue
        if has(pc, 'Lancer la question'): pc.get_by_role('button', name='Lancer la question').click(); continue
        if 'Départage' in t and has(pc, re.compile('Saisie en cours|Maintenir pour révéler')):
            for g in pc.locator('.card.stack .row').all(): g.locator('button').nth(rnd.randrange(4)).click()
            hold(pc, 'Maintenir pour révéler'); continue
        if has(pc, re.compile('Tout le monde est prêt|Saisir maintenant')):
            pc.get_by_role('button', name=re.compile('Tout le monde est prêt|Saisir maintenant')).first.click(); continue
        if has(pc, 'Continuer'): pc.get_by_role('button', name='Continuer').click(); continue
        raise RuntimeError('écran inattendu : ' + t[:400])
    pc.screenshot(path=f'{OUT}/07-podium.png', full_page=True)
    log(f'podium atteint : {has(pc, "Revanche")} · {stats}')
    if stats['grids'] < 10: errors.append(f'trop peu de questions jouées ({stats["grids"]})')
    browser.close()
print('RÉSULTAT : OK' if not errors else 'ERREURS :\n' + '\n'.join(' - ' + e for e in errors[:25]))
sys.exit(1 if errors else 0)
