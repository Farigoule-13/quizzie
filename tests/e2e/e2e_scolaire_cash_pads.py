"""Scolaire Cash, un téléphone par joueur (v1.0.0-rc.24) : réponses écrites, validées sur le téléphone de l’adversaire.
Lancer d'abord : node tools/relais-local/relais.mjs --port 8799 --no-open
Usage : python3 tests/e2e/e2e_scolaire_cash_pads.py [http://localhost:8799/]"""
import json, os, re, sys
from playwright.sync_api import sync_playwright
SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8799/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); OUT = '/tmp/shots-scolaire-cash-pads'; os.makedirs(OUT, exist_ok=True)
load = lambda f: json.load(open(os.path.join(ROOT, 'data/scolaire', f), encoding='utf-8'))['questions']
sol = {q['question']: (q['choix'][q['solution']], q['notion']) for q in load('prepa.json') + load('prepa-anciens.json') + load('images.json')} | {q['question']: (q['reponse'], q['notion']) for q in load('prepa-cash.json') + load('prepa-anciens-cash.json')}
errors = []
def watch(pg, n):
    pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errors.append(f'{n} : {e}')); pg.on('console', lambda m: errors.append(f'{n} : {m.text}') if m.type == 'error' else None)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    pc = b.new_context(viewport={'width': 1280, 'height': 760}, reduced_motion='reduce', locale='fr-FR').new_page(); watch(pc, 'PC')
    ev = lambda js: pc.evaluate("async()=>{const m=await import('./js/app.js');" + js + "}")
    pc.goto(SITE); pc.wait_for_selector('text=Nouvelle soirée')
    ev("await m.ensureSoiree(); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,2); d.mode='scolaire-cash'; d.opts={'scolaire-cash':{classe:'prepa',filiere:'MPSI',length:10}}; m.go('explain');")
    pc.get_by_role('button', name=re.compile('Un téléphone par joueur')).click(); pc.get_by_role('button', name='C’est parti !').click()
    pc.wait_for_selector('text=Pupitres (0/2)'); link = re.sub(r'^https?://[^/]+', SITE.rstrip('/'), pc.locator('.tv-join p.small.muted').last.inner_text().strip())
    phones = []
    for i, w in enumerate([390, 320]):
        ph = b.new_context(viewport={'width': w, 'height': 800}, has_touch=True, is_mobile=True, locale='fr-FR').new_page(); watch(ph, f'Tél {i+1}')
        ph.goto(link); ph.get_by_role('button', name=f'Joueur {i+1}').click(); ph.wait_for_selector(f'text=Joueur {i+1}, prêt !'); phones.append(ph)
    pc.get_by_role('button', name=re.compile('Commencer|C’est parti|Tout le monde|Continuer|Jouer')).first.click(); n = auto = judged = 0
    for _ in range(200):
        st = ev("const s=m.app.game.state, t=s.turns[s.step.turn]; return {name:s.step.name,turn:s.step.turn,unit:t?.unit};")
        if st['name'] == 'podium': break
        if st['name'] == 'vote': pc.get_by_role('button', name='C’est parti !').click(); pc.wait_for_timeout(100); continue
        if st['name'] == 'tiebreak-intro': pc.get_by_role('button', name='Lancer le départage').click(); continue
        if st['name'] == 'correction': pc.get_by_role('button', name='Au suivant').click(); continue
        ph, other = phones[st['unit']], phones[1 - st['unit']]
        if st['name'] == 'handoff': ph.get_by_role('button', name='Je suis prêt !').click()
        if st['name'] == 'question':
            ph.wait_for_selector('.question-text'); q = ph.locator('.question-text').inner_text(); good, notion = sol[q]
            t = ph.locator('main').inner_text()
            if not re.search('Mathématiques|Physique-chimie|Informatique|Sciences de l’ingénieur', t): errors.append('matière absente du téléphone : ' + t[:100])
            if notion in t.replace(q, ''): errors.append('notion affichée avant la réponse : ' + notion)
            if q in other.locator('main').inner_text(): errors.append('question visible sur l’autre téléphone')
            if n == 0: ph.screenshot(path=f'{OUT}/question.png')
            if ph.locator('.choice').count(): errors.append('propositions affichées')
            box = ph.locator('input[type=text]'); box.fill(good if n % 3 else 'réponse fantaisiste'); box.press('Enter'); n += 1; auto += bool(n % 3 != 1)
        if st['name'] == 'judge':
            other.wait_for_selector('text=Solution'); judged += 1
            if judged == 1: other.screenshot(path=f'{OUT}/validation.png')
            other.locator('.choice', has_text='Refusé').click()
        pc.wait_for_function("async([n,t])=>{const m=await import('./js/app.js');const s=m.app.game.state.step;return s.name!==n||s.turn!==t}", arg=[st['name'], st['turn']])
    st = ev("return m.app.game.state.step.name;"); print('questions répondues sur les téléphones :', n, '· étape', st)
    right = ev("return m.app.game.state.turns.filter(t=>t.oralOk).length;"); print('validées d’office :', right, '· jugées par l’adversaire :', judged)
    if right != auto or judged != n - auto: errors.append(f'validation : {right}/{auto} exactes, {judged}/{n - auto} jugées')
    if st != 'podium' or n < 10: errors.append('partie non terminée')
    pc.screenshot(path=f'{OUT}/podium-pc.png', full_page=True)
    for ph in phones:
        if ph.evaluate('document.documentElement.scrollWidth>innerWidth'): errors.append('défilement horizontal sur un téléphone')
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else errors); sys.exit(bool(errors))
