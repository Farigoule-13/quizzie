"""Partie à un seul joueur (v1.0.0-rc.5), dans Chromium à 390 px : Apéro, Prise de risque (validation par le joueur
lui-même) et Grand Pari (aucun joker : ni écran de jokers, ni main, ni joker de palier au Sprint). Vérifie aussi
l'écran « Quel jeu ? » : Duel et Fauteuil indisponibles avec une explication, « En équipes » grisé."""
import sys, re, os, random
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
OUT = '/tmp/shots-solo'; os.makedirs(OUT, exist_ok=True)
errors = []; report = []; rnd = random.Random(5)
def log(m): report.append(m); print(m, flush=True)
def has(page, name): return page.get_by_role('button', name=name).count() > 0
def click(page, name, exact=False): page.get_by_role('button', name=name, exact=exact).first.click()
def shot(page, key, width):
    page.screenshot(path=f'{OUT}/{width}-{key}.png', full_page=True)
def no_hscroll(page, where):
    w = page.evaluate('() => [document.documentElement.scrollWidth, window.innerWidth]')
    if w[0] > w[1] + 1: errors.append(f'défilement horizontal ({where}) {w}')
def hold(page, name):
    b = page.get_by_role('button', name=re.compile(name)).first
    b.scroll_into_view_if_needed(); box = b.bounding_box()
    page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    page.mouse.down(); page.wait_for_timeout(1150); page.mouse.up(); page.wait_for_timeout(150)

def play_gp(page, width, stats):
    for step in range(3000):
        page.wait_for_timeout(40)
        if has(page, 'Revanche'): return step
        t = page.inner_text('#app')
        if has(page, 'Valider le vote'):
            shot(page, 'vote', width)
            plus = page.get_by_role('button', name=re.compile('Une voix de plus'))
            for i in range(min(plus.count(), 2)): plus.nth(i).click()
            page.get_by_role('button', name='Valider le vote').click(); page.wait_for_timeout(300)
            page.locator('.overlay').wait_for(state='detached', timeout=8000); continue
        if has(page, 'Verrouiller les mises'):
            shot(page, 'bets', width); stats['bets'] += 1
            for card in page.locator('.vote-row').all():
                btns = [b for b in card.locator('button').all() if b.is_enabled()]
                rnd.choice(btns).click()
            page.get_by_role('button', name='Verrouiller les mises').click(); continue
        if has(page, 'J’ai tout lu'):
            shot(page, 'read', width); no_hscroll(page, 'lecture')
            page.get_by_role('button', name='J’ai tout lu').click(); continue
        if has(page, 'Valider les jokers'):
            shot(page, 'jokers', width)
            jb = page.locator('main button[title]')
            if jb.count() and rnd.random() < 0.6:
                jb.nth(rnd.randrange(jb.count())).click()
                tgt = page.locator('text=sur qui ?')
                if tgt.count():
                    page.locator('.card.stack').filter(has_text='sur qui ?').locator('.row').last.locator('button').first.click()
                stats['jokers'] += 1
            page.get_by_role('button', name='Valider les jokers').click(); continue
        if has(page, re.compile('Tout le monde est prêt')):
            shot(page, 'think', width)
            page.get_by_role('button', name=re.compile('Tout le monde est prêt')).click(); continue
        if has(page, 'Saisir maintenant'):
            shot(page, 'signal', width)
            page.get_by_role('button', name='Saisir maintenant').click(); continue
        if 'Saisissez les choix montrés' in t:
            shot(page, 'grid', width); no_hscroll(page, 'grille')
            for g in page.locator('[role=group]').all():
                bs = g.locator('button'); bs.nth(rnd.choice([0, 0, 1, 2, 3, 4])).click()
            hold(page, 'Maintenir pour révéler'); continue
        if has(page, 'Question suivante') or has(page, 'Résultats'):
            shot(page, 'correction', width); no_hscroll(page, 'correction')
            if rnd.random() < 0.08:
                page.get_by_role('button', name='✎ Corriger une saisie').click()
                page.locator('.dialog button').first.click(); page.locator('.dialog button').first.click()
                page.wait_for_timeout(100)
                if 'Correction :' in page.inner_text('#app'): stats['corrections'] += 1
                else: errors.append('bandeau de correction absent')
            name = 'Question suivante' if has(page, 'Question suivante') else 'Résultats'
            page.get_by_role('button', name=name).click(); continue
        if has(page, 'Lancer le Sprint'):
            shot(page, 'sprint-intro', width); stats['sprint'] += 1
            page.get_by_role('button', name='Lancer le Sprint').click(); continue
        if has(page, 'Signal !'):
            page.get_by_role('button', name='Signal !').click(); continue
        if has(page, re.compile('^👍 Vrai|: vrai')) and has(page, 'Révéler') is False and page.get_by_role('button', name=re.compile(': vrai$')).count():
            shot(page, 'sprint-q', width)
            for g in page.locator('.card.stack').all():
                bs = g.locator('button')
                if bs.count() >= 3: bs.nth(0 if rnd.random() < 0.6 else 1).click()
            continue
        if has(page, 'Révéler'):
            page.get_by_role('button', name='Révéler').click(); continue
        if has(page, 'Affirmation suivante') or has(page, re.compile('Fin du Sprint')):
            shot(page, 'sprint-reveal', width)
            pend = page.locator('.banner button')
            if pend.count(): stats['palier5'] += 1; pend.first.click(); continue
            name = 'Affirmation suivante' if has(page, 'Affirmation suivante') else re.compile('Fin du Sprint')
            page.get_by_role('button', name=name).click(); continue
        if has(page, 'Lancer la question'):
            shot(page, 'tb-intro', width); stats['tiebreak'] += 1
            page.get_by_role('button', name='Lancer la question').click(); continue
        if 'Départage' in t and page.locator('.card.stack .row').count() and has(page, 'Saisie en cours') or ('Départage' in t and has(page, re.compile('Maintenir pour révéler'))):
            for g in page.locator('.card.stack .row').all(): g.locator('button').nth(rnd.randrange(4)).click()
            hold(page, 'Maintenir pour révéler'); continue
        if has(page, 'Continuer'):
            page.get_by_role('button', name='Continuer').click(); continue
        raise RuntimeError('écran inattendu : ' + t[:400])
    raise RuntimeError('trop long')

def play_until_podium(page, width, mode, shots):
    steps = 0
    while steps < 400:
        steps += 1
        page.wait_for_timeout(60)
        txt = page.inner_text('#app')
        if page.get_by_role('button', name='Revanche').count():
            return steps
        btns = page.locator('#app button')
        def has(n): return page.get_by_role('button', name=n).count() > 0
        if has('Valider le vote'):
            if 'vote' not in shots: page.screenshot(path=f'{OUT}/{width}-vote.png', full_page=True); shots.add('vote')
            # 2 voix pour le 2e thème, 2 pour le 3e → égalité → roue
            plus = page.get_by_role('button', name=re.compile('Une voix de plus'))
            k = plus.count()
            if k >= 3: plus.nth(1).click(); plus.nth(1).click(); plus.nth(2).click(); plus.nth(2).click()
            else: plus.nth(0).click(); log(f'[{width}px] vote avec {k} thème(s) proposé(s)')
            click(page, 'Valider le vote'); page.wait_for_timeout(300); page.locator('.overlay').wait_for(state='detached', timeout=8000)
            no_hscroll(page, 'vote'); continue
        if has('Prêts !'):
            if 'handoff' not in shots: page.screenshot(path=f'{OUT}/{width}-handoff.png', full_page=True); shots.add('handoff')
            click(page, 'Prêts !'); continue
        if has(re.compile('^Deux choix')):
            if 'aid' not in shots: page.screenshot(path=f'{OUT}/{width}-aid.png', full_page=True); shots.add('aid')
            opts = [o for o in ['^Deux choix', '^Quatre choix', '^Sans indice'] if page.get_by_role('button', name=re.compile(o)).count()]
            if len(opts) == 2: log(f'[{width}px] question sans réponse orale possible : « Sans indice » masqué')
            page.get_by_role('button', name=re.compile(opts[steps % len(opts)])).click(); continue
        if has('J’ai répondu à voix haute'):
            click(page, 'J’ai répondu à voix haute'); continue
        if has(re.compile('Accordé')):
            if 'judge' not in shots: page.screenshot(path=f'{OUT}/{width}-judge.png', full_page=True); shots.add('judge')
            page.get_by_role('button', name=re.compile('Accordé')).click(); continue
        choices = page.locator('button.choice')
        if choices.count() and 'Réponse 1' in (choices.first.text_content() or ''):  # texte pour lecteur d'écran (v0.9.0)
            if 'question' not in shots: page.screenshot(path=f'{OUT}/{width}-question.png', full_page=True); shots.add('question')
            no_hscroll(page, 'question')
            choices.nth(steps % choices.count()).click(); page.wait_for_timeout(350); continue
        if has('Au suivant'):
            if 'correction' not in shots: page.screenshot(path=f'{OUT}/{width}-correction.png', full_page=True); shots.add('correction')
            click(page, 'Au suivant'); continue
        if has('Lancer le départage'):
            page.screenshot(path=f'{OUT}/{width}-tiebreak.png', full_page=True)
            click(page, 'Lancer le départage'); continue
        raise RuntimeError('écran inattendu : ' + txt[:300])
    raise RuntimeError('partie trop longue')

def setup(page, mode_label):
    page.goto(BASE); page.wait_for_selector('text=Nouvelle soirée')
    page.get_by_role('button', name=re.compile('Nouvelle soirée')).click(); page.wait_for_selector('text=Qui joue')
    click(page, re.compile('Chacun pour soi'))
    while page.locator('.names input').count() > 1: page.get_by_role('button', name='Joueurs : un de moins').click()
    if not page.get_by_role('button', name='Joueurs : un de moins').is_disabled(): errors.append('on peut descendre sous 1 joueur')
    page.locator('.names input').first.fill('Léa')
    click(page, 'Choisir le jeu'); page.wait_for_selector('text=Quel jeu ?')
    t = page.inner_text('#app')
    if '1 joueur' not in t: errors.append('« 1 joueur » absent de l’écran Quel jeu ?')
    for m in ('LE DUEL', 'LE FAUTEUIL'):
        b = page.get_by_role('button', name=re.compile(m))
        if b.count() and not b.first.is_disabled(): errors.append(f'{m} jouable à un joueur')
    if not page.get_by_role('button', name=re.compile('En équipes')).first.is_disabled(): errors.append('« En équipes » possible à 1')
    shot(page, f'mode-{mode_label}', 390)
    page.get_by_role('button', name=re.compile(mode_label)).first.click()
    click(page, 'Jouer')
    for _ in range(40):
        page.wait_for_timeout(100)
        if has(page, 'C’est parti !'): click(page, 'C’est parti !'); break

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for mode in ('APÉRO', 'PRISE DE RISQUE', 'LE GRAND PARI'):
        ctx = browser.new_context(viewport={'width': 390, 'height': 800}, has_touch=True, is_mobile=True, locale='fr-FR', reduced_motion='reduce')
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(f'console: {m.text}') if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
        setup(page, mode)
        if mode == 'LE GRAND PARI':
            stats = dict(bets=0, jokers=0, corrections=0, sprint=0, palier5=0, tiebreak=0)
            n = play_gp(page, 390, stats)
            if stats['jokers'] or stats['palier5']: errors.append(f'jokers proposés à un joueur seul : {stats}')
            log(f'Grand Pari à 1 joueur terminé ({n} écrans) · {stats}')
        else:
            n = play_until_podium(page, 390, mode, set())
            log(f'{mode.title()} à 1 joueur terminé en {n} actions')
        t = page.inner_text('#app')
        shot(page, f'podium-{mode[:4]}', 390)
        if 'Léa' not in t: errors.append(f'{mode} : podium sans le joueur')
        ctx.close()
    browser.close()

bad = [e for e in errors]
print('\n=== ' + ('AUCUNE ERREUR' if not bad else f'{len(bad)} ERREUR(S)') + ' ===')
for e in bad[:30]: print(' -', e)
sys.exit(1 if bad else 0)
