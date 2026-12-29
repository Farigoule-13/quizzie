"""Lycée et choix de la rentrée (v1.0.0-rc.31) : seconde, spécialités, séries, anciennes promotions, prépa de 2005, à 320 px ;
parties entières vérifiées question par question, stock élargi, rechargement, équipes, Scolaire Cash, seul, hors ligne."""
import os, re, sys
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
SHOTS = '/tmp/shots-lycee'; os.makedirs(SHOTS, exist_ok=True)
errors = []
def check(ok, msg):
    print(('✓ ' if ok else '✗ ') + msg)
    if not ok: errors.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 320, 'height': 700}, has_touch=True, reduced_motion='reduce', locale='fr-FR')
    pg = ctx.new_page(); pg.set_default_timeout(8000); offline = [False]
    pg.on('console', lambda m: errors.append('console : ' + m.text) if m.type == 'error' and not offline[0] else None)
    pg.on('pageerror', lambda e: errors.append('erreur : ' + str(e)))
    ev = lambda js: pg.evaluate("async()=>{const m=await import('./js/app.js');" + js + "}")
    btn = lambda name, **k: pg.get_by_role('button', name=name, **k)
    fits = lambda: pg.evaluate('document.documentElement.scrollWidth<=innerWidth')
    pg.goto(BASE); pg.wait_for_selector('text=Nouvelle soirée')
    btn('🎒 Mode Scolaire').click(); btn('👤 Chacun pour soi').click()
    while ev("return m.app.draft.people.length;") > 2: btn('Joueurs : un de moins').click()
    btn('Choisir le jeu').click(); card = pg.locator('.school-card'); card.wait_for()
    cb = lambda name, **k: card.get_by_role('button', name=name, **k)
    pressed = lambda name: cb(name).get_attribute('aria-pressed') == 'true'
    sel = lambda: ev("const s=m.draftSchool(); return {codes:s.codes,label:s.place.label,mats:s.place.matieres.map(x=>x.id),keys:s.keys};")
    def screen(name):
        small = pg.evaluate("[...document.querySelectorAll('.school-card button, .school-card select')].filter(b=>{const r=b.getBoundingClientRect();return r.width<48||r.height<48}).length")
        check(small == 0 and fits(), f'{name} : boutons d’au moins 48 px, sans défilement horizontal'); pg.screenshot(path=f'{SHOTS}/{name}.png', full_page=True)
    year = card.get_by_role('combobox', name='Année de rentrée')

    # Seconde : une seule sélection, sept matières, choix de la rentrée.
    cb(re.compile('^2de · Seconde, ')).click()
    check(len(sel()['mats']) == 7 and card.get_by_text('Époque').count() == 0, 'seconde : sept matières, ni époque ni spécialité'); screen('1-seconde')
    year.select_option(label=next(o for o in year.locator('option').all_inner_texts() if '2016' in o or '2011 à 2016' in o))
    check('snt' not in sel()['mats'] and 'rentrées 2011 à 2016' in sel()['label'], f'seconde de 2016 : pas de SNT ({sel()["label"]})')

    # Première : spécialités, trois au plus ; changer de classe revient au programme actuel.
    cb(re.compile('^1re · Première, ')).click()
    check(pressed('✓ Avec') and sel()['codes'] == ['1re-commun'] and year.input_value() == '2026', 'première : tronc commun et programme actuel d’office')
    for x in ('Maths', 'SVT', 'SES'): cb(re.compile(f'^1re, spécialité {x}$')).click()
    check(cb('1re, spécialité NSI').is_disabled() and len(sel()['codes']) == 4, 'première : trois spécialités, les autres grisées')
    cb('Sans', exact=True).click(); check(sel()['mats'] == ['maths', 'svt', 'ses'], 'sans le tronc commun : les trois spécialités'); screen('2-premiere')

    # Terminale : séries.
    cb(re.compile('^Tle · Terminale, ')).click()
    check(card.get_by_text('Philosophie, histoire-géo').count() == 1, 'terminale : matières à venir annoncées')
    cb('Terminale, spécialité SES').click(); cb('Terminale, spécialité HGGSP').count() == 0 or check(False, 'HGGSP sans question proposée')
    cb('Terminale, maths expertes').click(); check(set(sel()['mats']) == {'maths', 'enseignement-scientifique', 'ses'}, 'terminale : tronc commun, SES et maths expertes'); screen('3-terminale')
    cb('Séries S, ES, L, anciens programmes').click()
    check(cb('Terminale S', exact=True).get_attribute('aria-pressed') == 'true' and cb('Terminale L').count() == 0, 'séries : S d’office, L absente faute de questions')
    cb('Terminale S, spécialité SVT').click()
    check(sel()['codes'] == ['Tle-S', 'Tle-S-spe-svt'] and 'histoire-geo' not in sel()['mats'], f'terminale S : {sel()["label"]}'); screen('4-serie-s')

    def step(): return ev("const s=m.app.game?.state; return s?.meta?{name:s.step.name,done:s.turns.filter(t=>t.done).length}:null;")
    def play(label, cash=False, reload_at=None):
        n, seen_reload = 0, False
        for _ in range(900):
            st = step()
            if not st: pg.wait_for_timeout(80); continue
            if not fits(): check(False, f'{label} : débordement ({st["name"]})')
            if st['name'] == 'podium': return n
            if reload_at and n >= reload_at and not seen_reload and st['name'] == 'handoff':
                seen_reload = True; pg.reload(); btn(re.compile('Reprendre')).first.click(); btn(re.compile('Reprendre')).first.click(); check(step()['name'] == 'handoff', f'{label} : reprise après rechargement'); continue
            if st['name'] == 'vote':
                if btn('Valider le vote').count(): btn(re.compile('^Une voix de plus')).first.click(); btn('Valider le vote').click()
                else: btn(re.compile('C’est parti|Lancer la roue')).click()
                pg.wait_for_timeout(1200 if pg.locator('.overlay').count() else 50); continue
            if st['name'] == 'handoff': btn('Prêts !').click(); continue
            if st['name'] == 'question':
                n += 1
                if n == 1: pg.screenshot(path=f'{SHOTS}/{label}-question.png'); check('Programme de' not in pg.inner_text('body'), f'{label} : pas d’indice avant la réponse')
                if cash:
                    btn('Je ne sais pas (0)').click()
                else: pg.locator('.choices button').nth(n % 4).click()
                pg.wait_for_selector('text=Programme de')
                if n == 1: pg.screenshot(path=f'{SHOTS}/{label}-correction.png')
                continue
            if st['name'] == 'correction': btn('Au suivant').click(); continue
            if st['name'] == 'tiebreak-intro': btn('Lancer le départage').click(); continue
        return n
    # Toute question jouée figure au programme de l'un des codes, à la rentrée choisie.
    played = lambda y: ev(f"const s=m.app.game.state, B=await import('./js/questions/bank.js'), k=B.parseSchoolKey(s.meta.pick.keys[0]); return s.turns.every(t=>{{const q=m.bankOf(s).byId.get(t.qid); return B.periodsOf(q).some(p=>k.codes.includes(p.code)&&p.a<={y}&&{y}<=p.b)}});")
    done = lambda: step()['name'] == 'podium'

    year.select_option(label=next(o for o in year.locator('option').all_inner_texts() if '2016' in o or 'à 2019' in o)); btn('Jouer', exact=True).click()
    check('Terminale S, spécialité SVT (rentrées' in pg.inner_text('.list-plain'), 'règles : série, spécialité et rentrées affichées'); pg.screenshot(path=f'{SHOTS}/5-regles.png')
    btn('C’est parti !').click(); n = play('terminale-s', reload_at=4)
    check(done() and n >= 20 and played(2016), f'terminale S de 2016 : {n} questions, toutes au programme')
    check('Bilan par matière' in pg.inner_text('.school-report'), 'bilan par matière'); btn('Revanche').click(); pg.wait_for_timeout(200); n = play('revanche'); check(done() and played(2016), 'revanche dans la même sélection')

    # Stock trop faible : élargir à toutes les rentrées.
    ev("await m.newEvening(); const d=m.startDraftFromSoiree(); d.config='solo'; d.people=d.people.slice(0,2); d.mode='scolaire'; d.difficulty='facile'; d.opts={}; m.setDraftSchool(d,{classe:'2de',rentree:2009,matieres:['maths']}); m.go('mode');")
    pg.wait_for_selector('text=Pas assez de questions nouvelles'); btn('Jouer', exact=True).click(); dlg = pg.locator('.dialog'); dlg.wait_for(); pg.screenshot(path=f'{SHOTS}/6-stock.png')
    dlg.get_by_role('button', name='Élargir à toutes les rentrées').click(); pg.wait_for_selector('text=2de (toutes les rentrées)'); check(True, 'stock trop faible : élargi à toutes les rentrées')

    # Première, spécialités, en équipes avec vote ; prépa de 2005 ; Scolaire Cash en première L ; seul.
    for label, raw, y, cash, solo in [('specialites', "{classe:'1re',parcours:['1re-spe-hggsp','1re-spe-hlp'],how:'vote'}", 2026, False, False), ('prepa-2005', "{classe:'prepa',filiere:'MP',rentree:2005}", 2005, False, False),
                                 ('cash-1re-l', "{classe:'1re',epoque:'series',serie:'1re-L',rentree:2014}", 2014, True, False), ('cash-terminale', "{classe:'Tle',commun:false,parcours:['Tle-spe-nsi','Tle-spe-maths']}", 2026, True, True)]:
        mode = 'scolaire-cash' if cash else 'scolaire'
        ev(f"const d=m.startDraftFromSoiree(); const P=await import('./js/roster/people.js'); d.config='{'teams' if label == 'specialites' else 'solo'}'; d.teamCount=2; d.people=P.resizePeople(d.people,{1 if solo else 4}); if(d.config==='teams') m.reshuffleTeams(); d.mode='{mode}'; d.difficulty='melange'; d.opts={{scolaire:{{length:10}},'scolaire-cash':{{length:10}}}}; m.setDraftSchool(d,{raw}); m.go('mode');")
        pg.wait_for_selector('.school-card'); btn('Jouer', exact=True).click(); btn('C’est parti !').click(); pg.wait_for_timeout(200); n = play(label, cash)
        check(done() and n >= 8 and played(y), f'{label} : {n} questions, toutes au programme de {y}')
    btn('📊 La soirée').click(); pg.wait_for_selector('text=Scolaire'); check('MP (rentrées 2004 à 2013)' in pg.inner_text('body'), 'soirée : filière et rentrées lisibles')

    # PC, puis hors ligne.
    pg.set_viewport_size({'width': 1366, 'height': 768}); ev("await m.saveSettings({display:'pc'}); m.go('mode');"); pg.wait_for_selector('.school-card'); check(fits(), 'affichage PC'); pg.screenshot(path=f'{SHOTS}/7-pc.png')
    pg.goto(BASE); pg.wait_for_function('navigator.serviceWorker.controller!==null', timeout=60000); offline[0] = True; ctx.set_offline(True)
    pg.reload(); pg.wait_for_selector('text=Mode Scolaire', timeout=60000); check(ev("return m.app.school.school.classes.filter(c=>c.n).length;") == 5, 'hors ligne : cinq classes disponibles'); b.close()
print('=== AUCUNE ERREUR ===' if not errors else errors); sys.exit(bool(errors))
