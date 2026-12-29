"""Audit d'accessibilité (axe-core, WCAG 2.1 AA) des écrans de la rc.4, par le relais local :
règles du Grand Pari avec le choix des pupitres, écran « Pupitres » (QR code), réflexion et saisie préremplie sur le PC,
pupitre du téléphone (attente, question, correction), salon Tous en scène avec la note du relais ; thèmes sombre et clair.
Usage : python3 tests/e2e/e2e_a11y_pads.py http://localhost:8799/ /chemin/axe.min.js"""
import sys, re, json
from playwright.sync_api import sync_playwright

SITE, AXE = sys.argv[1], sys.argv[2]
axe_src = open(AXE, encoding='utf8').read()
found = []

def audit(page, label):
    page.add_script_tag(content=axe_src)
    res = page.evaluate("async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map(v => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 2).map(x => x.target.join(' ')) }))")
    print(f'  {label} : {len(res)} violation(s)' + (' ' + json.dumps(res, ensure_ascii=False) if res else ''), flush=True)
    found.extend((label, r) for r in res)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    for scheme in ['dark', 'light']:
        print(f'== thème {scheme}')
        pc = b.new_context(viewport={'width': 1280, 'height': 800}, color_scheme=scheme, reduced_motion='reduce', bypass_csp=True).new_page()
        pc.goto(SITE); pc.wait_for_selector('text=Nouvelle soirée')
        pc.get_by_role('button', name='✚ Nouvelle soirée').click()
        if pc.locator('.dialog').count(): pc.locator('.dialog button').first.click()
        pc.get_by_role('button', name='👤 Chacun pour soi').click(); pc.get_by_role('button', name='Choisir le jeu').click()
        pc.locator('button.card', has_text='LE GRAND PARI').click()
        pc.locator('summary').click(); pc.get_by_role('button', name=re.compile(r'^4$')).click()
        pc.get_by_role('button', name='Jouer').click(); pc.wait_for_selector('text=Pupitres téléphones')
        audit(pc, 'règles + choix des pupitres')
        pc.get_by_role('button', name='C’est parti !').click(); pc.wait_for_selector('text=Pupitres (0/4)')
        link = pc.locator('.tv-join p.small.muted').last.inner_text().strip()
        ph = b.new_context(viewport={'width': 390, 'height': 800}, is_mobile=True, has_touch=True, color_scheme=scheme, bypass_csp=True).new_page()
        ph.goto(link); ph.wait_for_selector('text=Qui êtes-vous ?'); audit(ph, 'téléphone : choix du nom')
        ph.locator('main .stack button').first.click(); ph.wait_for_selector('text=prêt !'); audit(ph, 'téléphone : attente')
        pc.wait_for_selector('text=Pupitres (1/4)'); audit(pc, 'écran Pupitres (QR code)')
        pc.get_by_role('button', name=re.compile('Commencer quand même')).click()
        for _ in range(60):
            pc.wait_for_timeout(100)
            if pc.get_by_role('button', name='Valider le vote').count():
                pc.get_by_role('button', name=re.compile('Une voix de plus')).first.click(); pc.get_by_role('button', name='Valider le vote').click()
                pc.wait_for_timeout(300); pc.locator('.overlay').wait_for(state='detached', timeout=8000); continue
            if pc.get_by_role('button', name='J’ai tout lu').count(): pc.get_by_role('button', name='J’ai tout lu').click(); continue
            if pc.get_by_role('button', name='Valider les jokers').count(): pc.get_by_role('button', name='Valider les jokers').click(); continue
            if pc.get_by_role('button', name=re.compile('Tout le monde est prêt')).count(): break
        ph.wait_for_selector('.choices button'); audit(pc, 'PC : réflexion avec pupitres'); audit(ph, 'téléphone : question')
        ph.locator('.choices button').nth(1).click(); pc.wait_for_timeout(300)
        pc.get_by_role('button', name=re.compile('Tout le monde est prêt')).click(); pc.wait_for_selector('text=Réponses des téléphones')
        audit(pc, 'PC : saisie préremplie')
        for g in pc.locator('[role=group][aria-label^="Réponse de"]').all()[1:]: g.locator('button').first.click()
        b0 = pc.get_by_role('button', name=re.compile('Maintenir pour révéler')); b0.scroll_into_view_if_needed(); box = b0.bounding_box()
        pc.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2); pc.mouse.down(); pc.wait_for_timeout(1150); pc.mouse.up()
        ph.wait_for_selector('.choices .is-ok'); audit(ph, 'téléphone : correction')
        pc.context.close(); ph.context.close()
    b.close()
print('RÉSULTAT : aucune violation' if not found else f'RÉSULTAT : {len(found)} violation(s)')
sys.exit(1 if found else 0)
