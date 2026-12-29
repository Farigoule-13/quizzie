"""Tous en scène avec écran télé (v1.0.0-rc.3) : un ordinateur 1280 × 720 ouvre le salon et sert d'écran sans jouer ;
3 téléphones simulés (390, 320, 390 px) rejoignent par le lien du QR code et jouent toute la partie express.
Vérifie : l'écran ne prend aucun pupitre, ne montre jamais la solution avant la correction, n'importe quel téléphone
lance et enchaîne, la fermeture de l'écran met en pause et son retour (depuis l'accueil) reprend la partie.
Service local requis (wrangler dev, version 0.5.0)."""
import sys, re, random, os
from playwright.sync_api import sync_playwright

SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
SERVICE = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:8787'
OUT = '/tmp/shots-tv'; os.makedirs(OUT, exist_ok=True)
rnd = random.Random(7)
errors, seen = [], set()
stats = {k: 0 for k in ['votes', 'jokers', 'answers', 'buzz', 'holds', 'loges', 'next', 'reveals']}

def log(m): print(m, flush=True)
def btn(page, name): return page.get_by_role('button', name=name)
def has(page, name): return btn(page, name).count() > 0
def shot(page, key):
    if key in seen: return
    seen.add(key); page.screenshot(path=f'{OUT}/{key}.png', full_page=True)
def hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')

def watch(page, label):
    page.set_default_timeout(3000)
    page.on('console', lambda m: errors.append(f'[{label}] console {m.type}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'[{label}] pageerror: {e}'))

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    tvctx = browser.new_context(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce', color_scheme='dark')
    widths = [390, 320, 390]
    ctxs = [browser.new_context(viewport={'width': w, 'height': 800}, has_touch=True, is_mobile=True) for w in widths]
    tv = tvctx.new_page(); watch(tv, 'télé')
    tv.goto(f'{SITE}?service={SERVICE}'); tv.wait_for_selector('text=Nouvelle soirée')
    btn(tv, re.compile('Nouvelle soirée')).click()
    tv.wait_for_selector('text=Qui joue')
    btn(tv, re.compile('Chacun pour soi')).click()
    while tv.locator('.names input').count() > 3: btn(tv, re.compile('un de moins')).first.click()
    while tv.locator('.names input').count() < 3: btn(tv, re.compile('un de plus')).first.click()
    for i, n in enumerate(['Alice', 'Bruno', 'Chloé']): tv.locator('.names input').nth(i).fill(n)
    btn(tv, 'Choisir le jeu').click()
    tv.get_by_role('button', name=re.compile('TOUS EN SCÈNE')).click()
    tv.locator('summary').click(); tv.get_by_label('Partie express (12 questions)').check()
    btn(tv, 'Jouer').click(); tv.wait_for_selector('text=Cet appareil')
    if tv.get_by_role('button', name=re.compile('Écran télé')).get_attribute('aria-pressed') != 'true': errors.append('écran télé non proposé par défaut sur ordinateur')
    shot(tv, '01-explain-tv')
    btn(tv, re.compile('Ouvrir le salon sur cet écran')).click()
    tv.wait_for_selector('.live.tv .big'); code = tv.locator('.live .big').first.inner_text().strip()
    log(f'salon {code}')
    if tv.locator('svg.qr').count() != 1: errors.append('QR code absent')
    link = tv.locator('.tv-join p.small.muted').last.inner_text().strip()
    log('lien du QR : ' + link)
    if f'salon={code}' not in link: errors.append('lien du salon incorrect')
    if tv.locator('.live button.card:not([disabled])').count(): errors.append('pupitres cliquables sur la télé')
    phones = []
    for i, name in enumerate(['Alice', 'Bruno', 'Chloé']):
        pg = ctxs[i].new_page(); watch(pg, name)
        pg.goto(link); pg.wait_for_selector('text=Choisissez votre pupitre', timeout=10000)
        pg.get_by_role('button', name=re.compile(name)).click(); pg.wait_for_selector('text=ce téléphone')
        phones.append(pg)
    tv.wait_for_selector('text=Lever le rideau'); shot(tv, '02-lobby-tv'); hscroll(phones[1], 'lobby 320')
    if '★ hôte' in tv.inner_text('#app'): errors.append('un pupitre est marqué hôte')
    btn(phones[2], re.compile('Lever le rideau')).click()  # n'importe quel téléphone lance
    labels = ['Alice', 'Bruno', 'Chloé']
    st = {'cut': False, 'back': False, 'podium': False, 'tv_question': 0, 'tv_paused_seen': False}

    def tv_check():
        if tv is None or tv.is_closed(): return
        t = tv.inner_text('#app', timeout=2000)
        if tv.locator('.choices button, .buzzer, .joker-grid').count(): errors.append('commandes de pupitre sur la télé')
        q = tv.locator('.tv-board').count() and ('Répondez sur vos téléphones' in t or 'TOP' in t or 'Préparez-vous' in t or 'a la main' in t)
        if q:
            st['tv_question'] += 1; shot(tv, f'05-question-tv-{st["tv_question"] % 3}')
            if tv.locator('.tv-board li.good').count(): errors.append('solution visible sur la télé avant la correction')
        if 'Votez pour le thème' in t: shot(tv, '03-vote-tv')
        if 'JOKER ?' in t: shot(tv, '04-joker-tv')
        if 'Question suivante' in t or 'Résultats' in t: shot(tv, '06-reveal-tv')
        if 'Les Loges' in t: shot(tv, '07-loges-tv')
        hscroll(tv, 'télé')

    def act(i, pg):
        t = pg.inner_text('#app', timeout=2000)
        if 'Bravo' in t or 'Ex æquo' in t:
            if all('Bravo' in pp.inner_text('#app') or 'Ex æquo' in pp.inner_text('#app') for pp in phones):
                st['podium'] = True; return True
            return False
        if 'Pause' in t:
            if 'écran télé' in t: st['tv_paused_seen'] = True; shot(pg, '10-pause-ecran')
            return False
        if 'Votez pour le thème' in t and pg.locator('.choice.picked').count() == 0:
            pg.locator('.choices button').first.click(); stats['votes'] += 1; return False
        if 'JOKER ?' in t and has(pg, 'Pas de joker'):
            enabled = pg.locator('.joker-grid button:not([disabled])')
            if rnd.random() < 0.3 and enabled.count():
                enabled.nth(rnd.randrange(enabled.count())).click(); pg.wait_for_timeout(100)
                if 'sur quelle équipe' in pg.inner_text('#app'): pg.locator('.card .row button').first.click()
                stats['jokers'] += 1
            else: btn(pg, 'Pas de joker').click()
            return False
        if pg.locator('.buzzer').count():
            b = pg.locator('.buzzer')
            if b.is_enabled(timeout=500) and rnd.random() < 0.6: b.click(timeout=1000); stats['buzz'] += 1
            return False
        if 'À vous !' in t:
            opts = pg.locator('.choices button:not([disabled])')
            if opts.count(): opts.nth(rnd.randrange(opts.count())).click(); stats['holds'] += 1
            return False
        if pg.locator('.choices button.choice:not([disabled])').count() and ('Manche 1' in t or 'Manche 2' in t or 'simultanés' in t) and 'Réponse envoyée' not in t:
            opts = pg.locator('.choices button.choice:not([disabled])')
            opts.nth(rnd.randrange(opts.count())).click(); stats['answers'] += 1; return False
        if 'À vous de choisir une loge' in t:
            pg.locator('.loge:not([disabled])').first.click(); stats['loges'] += 1; return False
        if has(pg, 'Question suivante') or has(pg, 'Résultats') or has(pg, 'Podium'):
            stats['reveals'] += 1
            tv_check()
            if not st['cut'] and stats['next'] == 3:
                st['cut'] = True; log('fermeture de l’écran télé'); tv.close(); return True
            for name in ['Question suivante', 'Résultats', 'Podium']:
                if has(pg, name): btn(pg, name).first.click(); stats['next'] += 1; break
        return False

    for step in range(8000):
        if not st['cut'] or st['back']:
            try: tv_check()
            except Exception as e:
                if not any(k in str(e) for k in ('Timeout', 'detached', 'closed', 'not attached')): raise
        i = step % 3; pg = phones[i]
        try:
            act(i, pg)
        except Exception as e:
            if not any(k in str(e) for k in ('Timeout', 'detached', 'closed', 'not attached')): raise
        if st['podium']: break
        if st['cut'] and not st['back'] and st['tv_paused_seen']:
            tv = tvctx.new_page(); watch(tv, 'télé-retour')
            tv.goto(SITE + f'?service={SERVICE}'); tv.wait_for_selector('text=Revenir au salon', timeout=10000)
            tv.get_by_role('button', name=re.compile('Revenir au salon')).click()
            tv.wait_for_selector('.live.tv', timeout=10000); st['back'] = True; log('écran télé revenu')
            phones[0].wait_for_timeout(800)
            if 'Pause' in phones[0].inner_text('#app'): errors.append('la partie ne reprend pas au retour de l’écran')
        phones[0].wait_for_timeout(40)
    tv.wait_for_timeout(500)
    tvt = tv.inner_text('#app')
    shot(tv, '20-podium-tv')
    if not ('Bravo' in tvt or 'Ex æquo' in tvt): errors.append('podium absent de la télé')
    log(f'podium : {st["podium"]} · pause vue : {st["tv_paused_seen"]} · retour : {st["back"]} · questions vues sur la télé : {st["tv_question"]}')
    log(f'statistiques : {stats}')
    log('télé : ' + ' | '.join(l for l in tvt.splitlines() if l.strip())[:260])
    browser.close()

bad = [e for e in errors if 'WebSocket' not in e and 'ERR_CONNECTION' not in e]
log(f'erreurs : {len(bad)}'); [log('  ' + e) for e in bad[:20]]
ok = st['podium'] and st['back'] and st['tv_paused_seen'] and st['tv_question'] > 0 and not bad
log('RÉSULTAT : ' + ('OK' if ok else 'ÉCHEC'))
sys.exit(0 if ok else 1)
