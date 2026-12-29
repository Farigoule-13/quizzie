"""Un téléphone par joueur dans les modes à tour de rôle (v1.0.0-rc.9), par le relais local : La Roulette à 3 joueurs,
tour par tour, comme avec un service resté en 0.8.0 (le jeu simultané est testé par e2e_ensemble.py).
Un PC (1280 × 760) porte la partie ; Joueur 1 et Joueur 2 ont un téléphone (390 et 320 px), Joueur 3 n'en a pas et
joue sur le PC. Vérifie : option proposée et service 0.8.0, vote du thème en secret sur les téléphones (le vote du
joueur sans téléphone se saisit sur le PC), « Je suis prêt », question masquée sur les autres téléphones, réponses
Duo et Carré, Cash écrit (validé d'office quand il est exact, sinon validé sur le téléphone du joueur suivant),
partie menée jusqu'au podium, aucune erreur console, pas de défilement horizontal.
Lancer d'abord : node tools/relais-local/relais.mjs --port 8799 --no-open
Usage : python3 tests/e2e/e2e_turnpads.py [http://localhost:8799/]"""
import sys, re, os, json
from playwright.sync_api import sync_playwright

SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8799/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = '/tmp/shots-turnpads'; os.makedirs(OUT, exist_ok=True)
errors, seen = [], set()
stats = dict(votesPhone=0, ready=0, phoneAnswers=0, cashExact=0, cashJudgedOnPhone=0, masked=0, hostTurns=0)
idx = json.load(open(os.path.join(ROOT, 'data/questions/index.json'), encoding='utf-8'))
bank = [q for p in idx['paquets'] for q in json.load(open(os.path.join(ROOT, 'data/questions', p['fichier']), encoding='utf-8'))['questions'] if q['type'] == 'qcm']
sol = {}
for q in bank: sol.setdefault(q['question'], q['choix'][q['solution']])

def log(m): print(m, flush=True)
def has(page, name): return page.get_by_role('button', name=name).count() > 0
def shot(page, key):
    if key not in seen: seen.add(key); page.screenshot(path=f'{OUT}/{key}.png', full_page=True)
def no_hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')
def watch(page, label):
    page.set_default_timeout(5000)
    page.on('console', lambda m: errors.append(f'[{label}] console {m.type}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(f'[{label}] pageerror: {e}'))
def wait_until(fn, ms=4000):
    for _ in range(ms // 100):
        if fn(): return True
        pc.wait_for_timeout(100)
    return False

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    pc = browser.new_context(viewport={'width': 1280, 'height': 760}, reduced_motion='reduce', locale='fr-FR').new_page(); watch(pc, 'PC')
    pc.goto(SITE); pc.wait_for_selector('text=Nouvelle soirée')
    pc.evaluate("""async()=>{const m=await import('./js/app.js'); await m.ensureSoiree(); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,3); d.mode='roulette'; d.opts={roulette:{length:2,format:[1,1,1],superCash:'fin'}}; m.go('explain');}""")
    pc.wait_for_selector('text=Chacun son téléphone'); shot(pc, '01-explain')
    pc.get_by_role('button', name=re.compile('Un téléphone par joueur')).click()
    pc.get_by_role('button', name='C’est parti !').click()
    pc.wait_for_selector('text=Pupitres (0/3)', timeout=8000); shot(pc, '02-qr')
    link = pc.locator('.tv-join p.small.muted').last.inner_text().strip()
    log('lien : ' + link)
    if 'banc=' not in link: errors.append(f'lien incorrect : {link}')
    link = re.sub(r'^https?://[^/]+', SITE.rstrip('/'), link)
    phones = {}
    for i, w in enumerate([390, 320]):
        ph = browser.new_context(viewport={'width': w, 'height': 800}, has_touch=True, is_mobile=True, locale='fr-FR').new_page(); watch(ph, f'Tél {i+1}')
        ph.goto(link); ph.wait_for_selector('text=Qui êtes-vous ?')
        ph.get_by_role('button', name=f'Joueur {i+1}').click(); ph.wait_for_selector(f'text=Joueur {i+1}, prêt !')
        phones[f'Joueur {i+1}'] = ph
    pc.wait_for_selector('text=Pupitres (2/3)')
    pc.evaluate("async()=>{const m=await import('./js/app.js'); m.app.pads.version='0.8.0';}")
    pc.get_by_role('button', name=re.compile('Commencer quand même')).click()
    pc.wait_for_selector('text=La roue a parlé')
    rounds = 0
    for step in range(260):
        t = pc.locator('main').inner_text()
        if has(pc, '📱 Voter sur les téléphones'):
            pc.get_by_role('button', name='📱 Voter sur les téléphones').click(); pc.wait_for_timeout(300)
            for k, (name, ph) in enumerate(phones.items()):
                ph.wait_for_selector('text=Votez en secret'); shot(ph, f'03-vote-{k}')
                ph.locator('.choice').nth(k).click(); stats['votesPhone'] += 1
            wait_until(lambda: pc.locator('main').inner_text().count('✓ a voté') >= 0 and 'Dépouiller (2/3' in pc.locator('main').inner_text())
            row = pc.locator('[role=group][aria-label="Vote de Joueur 3"]')
            row.locator('button').nth(2).click(); pc.wait_for_timeout(150); shot(pc, '04-vote-pc')
            pc.get_by_role('button', name=re.compile('Dépouiller le vote')).click(); pc.wait_for_timeout(2400); rounds += 1
            continue
        if has(pc, 'Prêts !'):
            who = re.search(r'Lumière sur (Joueur \d)', t).group(1)
            if who in phones:
                ph = phones[who]
                ph.wait_for_selector('text=Je suis prêt'); shot(ph, '05-ready')
                other = [x for n, x in phones.items() if n != who][0]
                ph.get_by_role('button', name='Je suis prêt !').click(); stats['ready'] += 1
                if not wait_until(lambda: not has(pc, 'Prêts !')): errors.append('« Je suis prêt » sans effet'); break
                other.wait_for_timeout(400)
                ot = other.locator('main').inner_text()
                if f'À {who} de jouer' in ot: stats['masked'] += 1
                else: errors.append(f'autre téléphone pas masqué : {ot[:120]}')
                ph.wait_for_selector('.question-text'); shot(ph, '06-question')
                q = ph.locator('.question-text').inner_text()
                if ph.locator('.cash-input').count():
                    ph.locator('.cash-input').fill(sol.get(q, 'zzz').upper() if stats['cashExact'] < 2 else 'Truc approximatif')
                    shot(ph, '07-cash'); ph.get_by_role('button', name='Envoyer ma réponse').click()
                    if stats['cashExact'] < 2: stats['cashExact'] += 1
                else:
                    ph.locator('.choice').first.click(); stats['phoneAnswers'] += 1
                wait_until(lambda: has(pc, 'Au suivant') or has(pc, re.compile('Accordé')))
            else:
                pc.get_by_role('button', name='Prêts !').click(); stats['hostTurns'] += 1
            continue
        if has(pc, re.compile('Accordé')):
            judge = re.search(r'Validation par\s*\S*\s*(Joueur \d)', t)
            jn = judge.group(1) if judge else None
            if jn in phones:
                ph = phones[jn]; ph.wait_for_selector('text=Était-elle juste'); shot(ph, '08-judge')
                ph.get_by_role('button', name='✓ Accordé').click(); stats['cashJudgedOnPhone'] += 1
                if not wait_until(lambda: has(pc, 'Au suivant')): errors.append('arbitrage du téléphone sans effet'); break
            else: pc.get_by_role('button', name=re.compile('Accordé')).first.click()
            continue
        if pc.locator('.cash-input').count():
            pc.locator('.cash-input').fill('je ne sais pas'); pc.get_by_role('button', name='Valider ma réponse').click(); continue
        if pc.locator('.choice').count(): pc.locator('.choice').first.click(); pc.wait_for_timeout(350); continue
        if has(pc, 'Au suivant'): pc.get_by_role('button', name='Au suivant').click(); pc.wait_for_timeout(150); continue
        if has(pc, re.compile('Revanche')): shot(pc, '09-podium'); break
        if has(pc, re.compile('départage', re.I)): pc.get_by_role('button', name=re.compile('départage', re.I)).first.click(); continue
        errors.append(f'écran inattendu : {t[:300]}'); break
    for n, ph in phones.items(): no_hscroll(ph, n); shot(ph, f'10-end-{n}')
    log(f'manches : {rounds} · {stats}')
    if not has(pc, re.compile('Revanche')): errors.append('partie non terminée')
    if stats['votesPhone'] < 4 or stats['ready'] < 6 or stats['masked'] < 6 or stats['cashExact'] < 1 or stats['phoneAnswers'] < 4:
        errors.append(f'parcours incomplet : {stats}')

    # ---- 2. Prise de risque à 2, les deux au téléphone : aide choisie et Cash écrit sur le téléphone ----
    # ---- 3. Contre-la-montre à 2 : chaque série se joue sur le téléphone du joueur ----
    for mode, opts in (('risque', '{risque:{length:12}}'), ('relais', '{relais:{length:1}}')):
        pc.evaluate("""async()=>{const m=await import('./js/app.js'); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,2); d.mode='%s'; d.opts=%s; d.pads=true; m.go('explain');}""" % (mode, opts))
        pc.wait_for_selector('text=Chacun son téléphone'); pc.get_by_role('button', name='C’est parti !').click()
        pc.wait_for_selector('text=Pupitres (0/2)', timeout=8000)
        link = re.sub(r'^https?://[^/]+', SITE.rstrip('/'), pc.locator('.tv-join p.small.muted').last.inner_text().strip())
        for ph in phones.values(): ph.goto('about:blank')
        for i, ph in enumerate(phones.values()):
            ph.goto(link); ph.wait_for_selector('text=Qui êtes-vous ?'); ph.get_by_role('button', name=f'Joueur {i+1}').click(); ph.wait_for_selector(f'text=Joueur {i+1}, prêt !')
        pc.wait_for_selector('text=Pupitres (2/2)'); pc.get_by_role('button', name=re.compile('Tout le monde est là')).click()
        n = dict(aids=0, answers=0, cash=0, series=0)
        for step in range(400):
            t = pc.locator('main').inner_text()
            if has(pc, 'Valider le vote'):
                pc.get_by_role('button', name=re.compile('Une voix de plus')).first.click(); pc.get_by_role('button', name='Valider le vote').click(); pc.wait_for_timeout(300); continue
            ready = [ph for ph in phones.values() if ph.get_by_role('button', name='Je suis prêt !').count()]
            if ready:
                ready[0].get_by_role('button', name='Je suis prêt !').click(); pc.wait_for_timeout(350)
                if mode == 'relais': n['series'] += 1
                continue
            active = [ph for ph in phones.values() if ph.locator('.choice:not([disabled])').count() or ph.locator('.cash-input').count()]
            if active:
                ph = active[0]
                if ph.locator('.cash-input').count():
                    ph.locator('.cash-input').fill('peut-être'); ph.get_by_role('button', name='Envoyer ma réponse').click(); n['cash'] += 1
                else:
                    labels = ph.locator('.choice').all_inner_texts()
                    k = 2 if any('Sans indice' in l for l in labels) and n['aids'] % 3 == 2 else 0
                    if any(' pt' in l for l in labels): n['aids'] += 1
                    else: n['answers'] += 1
                    ph.locator('.choice').nth(k).click()
                pc.wait_for_timeout(300); continue
            if has(pc, 'Au suivant'): pc.get_by_role('button', name='Au suivant').click(); pc.wait_for_timeout(150); continue
            if has(pc, re.compile('Accordé')): pc.get_by_role('button', name=re.compile('Refusé')).first.click(); continue
            if has(pc, re.compile('Revanche')): break
            if has(pc, re.compile('départage|mini-relais', re.I)): pc.get_by_role('button', name=re.compile('départage|Lancer|Partez', re.I)).first.click(); continue
            if has(pc, 'Partez !') or has(pc, 'Prêts !'): pc.wait_for_timeout(300); continue
            pc.wait_for_timeout(300)
        log(f'{mode} : {n}')
        if not has(pc, re.compile('Revanche')): errors.append(f'{mode} : partie non terminée ({pc.locator("main").inner_text()[:200]})')
        if mode == 'risque' and (n['aids'] < 10 or n['answers'] < 5 or n['cash'] < 1): errors.append(f'risque : parcours incomplet {n}')
        if mode == 'relais' and (n['series'] < 2 or n['answers'] < 4): errors.append(f'relais : parcours incomplet {n}')
    browser.close()
print('\n'.join(errors) if errors else 'OK : pupitres à tour de rôle sans erreur')
sys.exit(1 if errors else 0)
