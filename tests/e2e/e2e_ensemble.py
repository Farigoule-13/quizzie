"""La Roulette et Le Duel joués en même temps et le bouton « Prêt » des téléphones (v1.0.0-rc.25), par le relais local.
1. Deux joueurs, deux téléphones : la même question en même temps, chrono, Cash, « Prêt pour la suite ».
2. Trois joueurs dont un sans téléphone : il répond sur l'écran principal ; pause et rechargement en plein tour.
3. Duel : aide puis réponse en même temps, question suivante sans rien toucher, partie entière jusqu'au podium.
4. Apéro, Prise de risque et Contre-la-montre : « Prêt pour la suite » fait passer au tour suivant.
Lancer d'abord : node tools/relais-local/relais.mjs --port 8799 --no-open
Usage : python3 tests/e2e/e2e_ensemble.py [http://localhost:8799/]"""
import os, re, sys
from playwright.sync_api import sync_playwright
SITE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8799/'
OUT = '/tmp/shots-ensemble'; os.makedirs(OUT, exist_ok=True)
errors = []; shots = set()
def check(ok, what):
    if not ok: errors.append(what); print('  ✗', what, flush=True)
def watch(pg, n):
    pg.set_default_timeout(8000); pg.on('pageerror', lambda e: errors.append(f'{n} : {e}')); pg.on('console', lambda m: errors.append(f'{n} : {m.text}') if m.type == 'error' else None)
def shot(pg, key):
    if key not in shots: shots.add(key); pg.screenshot(path=f'{OUT}/{key}.png', full_page=True)
def hs(pg, w): check(not pg.evaluate('document.documentElement.scrollWidth>innerWidth'), 'défilement horizontal : ' + w)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None, args=['--no-sandbox', '--no-proxy-server'])
    pc = b.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce', locale='fr-FR').new_page(); watch(pc, 'PC')
    ev = lambda js: pc.evaluate("async()=>{const m=await import('./js/app.js');const g=m.app.game,s=g?.state;" + js + "}")
    step = lambda: ev("return {name:s.step.name,turn:s.step.turn??null,turns:s.step.turns??null,round:s.step.round??null}")
    def until(fn, what, ms=8000):
        for _ in range(ms // 100):
            if fn(): return True
            pc.wait_for_timeout(100)
        check(False, 'délai : ' + what + ' ' + str(step())); raise SystemExit('\n'.join(errors))
    def start(mode, players, phones, opts, timer=0, cfg='solo'):
        pc.goto(SITE); pc.wait_for_selector('text=Nouvelle soirée')
        ev(f"await m.ensureSoiree(); const d=m.startDraftFromSoiree(); d.config='{cfg}'; while(d.people.length<{players}) d.people.push({{id:'x'+d.people.length,name:''}}); d.people=d.people.slice(0,{players}); d.teamCount=2; if(d.config==='teams') m.reshuffleTeams(); d.mode='{mode}'; d.timer={timer}; d.pads=true; d.opts={{'{mode}':{opts}}}; m.go('explain');")
        if mode == 'roulette': check('en même temps' in pc.inner_text('#app'), 'explication du jeu simultané')
        pc.get_by_role('button', name='C’est parti !').click(); pc.wait_for_selector('text=/Pupitres \\(0/')
        link = re.sub(r'^https?://[^/]+', SITE.rstrip('/'), pc.locator('.tv-join p.small.muted').last.inner_text().strip()); out = []
        for i in range(phones):
            ph = b.new_context(viewport={'width': [390, 320, 360][i], 'height': 780}, has_touch=True, is_mobile=True, locale='fr-FR').new_page(); watch(ph, f'Tél {i+1}')
            ph.goto(link); ph.wait_for_selector('text=Qui êtes-vous ?'); ph.locator('main .stack button').nth(i).click(); ph.wait_for_selector('text=/, prêt !/'); out.append(ph)
        pc.get_by_role('button', name=re.compile('Commencer quand même|Tout le monde est là')).click(); return out
    def vote(P):
        if pc.get_by_role('button', name='📱 Voter sur les téléphones').count():
            pc.get_by_role('button', name='📱 Voter sur les téléphones').click()
            for ph in P: ph.wait_for_selector('text=Votez en secret'); ph.locator('.choice').first.click()
            until(lambda: pc.get_by_role('button', name=re.compile('^Dépouiller')).is_enabled() and 'Dépouiller (0' not in pc.inner_text('#app'), 'votes'); pc.wait_for_timeout(300)
            pc.get_by_role('button', name=re.compile('^Dépouiller')).click()
        else: pc.locator('.vote-row button').nth(1).click(); pc.get_by_role('button', name='Valider le vote').click()
        until(lambda: step()['name'] != 'vote' and not pc.locator('.overlay').count(), 'dépouillement')
    def judge(P):
        while step()['name'] == 'judge':
            t = step()['turn']; act = [x for x in P if x.get_by_role('button', name='Refusé').count()]
            if act: act[0].get_by_role('button', name='Refusé').click()
            else: pc.get_by_role('button', name=re.compile('Refusé')).click()
            until(lambda: step()['name'] != 'judge' or step()['turn'] != t, 'arbitrage')
    def ready(P, name, w):  # tant qu'un téléphone n'a pas confirmé, rien ne bouge
        for i, ph in enumerate(P):
            ph.get_by_role('button', name=name).wait_for(); hs(ph, w)
            if i == len(P) - 1 and i: pc.wait_for_timeout(250); check(step() == st0, f'{w} : parti sans attendre tout le monde')
            if i == 0: st0 = step()
            ph.get_by_role('button', name=name).click()
        until(lambda: step() != st0, w)
    for cfg, players, phones in (('solo', 2, 2), ('teams', 4, 2), ('solo', 3, 2)):
        w = f'roulette {cfg} {players} joueurs, {phones} téléphones'; n = dict(tours=0, cash=0, ici=0, tb=0); expired = paused = False
        P = start('roulette', players, phones, "{length:2,format:[1,1,1],superCash:'fin'}", 20, cfg)
        for _ in range(60):
            s = step()
            if s['name'] == 'podium': break
            if s['name'] == 'vote': vote(P); continue
            if s['name'] == 'tiebreak-intro': n['tb'] += 1; pc.get_by_role('button', name='Lancer le départage').click(); continue
            if s['name'] == 'handoff': pc.wait_for_selector('text=Tout le monde joue !'); shot(P[0], '1-pret'); shot(pc, '1-pc-pret'); ready(P, 'Je suis prêt !', w + ' départ'); continue
            if s['name'] == 'judge': judge(P); continue
            if s['name'] == 'tour':
                for ph in P: ph.locator('.choice:not([disabled]), .cash-input').first.wait_for()
                qs = [ph.locator('.question-text').inner_text() for ph in P]; sup = ev('return !!s.turns[s.step.turns[0]].superCash'); n['super'] = n.get('super', 0) + sup; check(len(set(qs)) == (len(P) if sup else 1), f'{w} : question commune ? super cash={sup}')
                if sup: check(ev('const t=s.step.turns.map(i=>s.turns[i]);return new Set(t.map(x=>x.qid)).size===t.length&&new Set(t.map(x=>x.level+x.theme)).size===1'), w + ' : Super Cash, une question chacun, même thème et même niveau'); shot(pc, '2-pc-super'); shot(P[0], '2-super')
                body = pc.inner_text('#app'); check((qs[0] in body) != sup, w + ' : question commune sur l’écran principal'); check(all(ph.locator('.timer').count() == 1 for ph in P) and pc.locator('.timer').count() == 1, w + ' : chrono')
                for ph in P: hs(ph, 'question')
                cash = P[0].locator('.cash-input').count(); shot(P[0], '2-cash' if cash else '2-question'); shot(pc, '2-pc-tour')
                if players == 3 and not paused:  # pause, puis rechargement en plein tour, un joueur ayant répondu
                    paused = True; P[1].locator('.choice').first.click(); until(lambda: ev('return s.turns.filter(t=>t.got).length') == 1, 'première réponse')
                    pc.get_by_role('button', name='Pause').click(); P[0].wait_for_selector('text=Partie en pause'); check('Chrono figé' in pc.inner_text('#app'), 'pause'); pc.wait_for_timeout(300)
                    pc.get_by_role('button', name='Reprendre').click(); P[0].locator('.choice').first.wait_for(); P[1].wait_for_selector('text=Les autres répondent')
                    check(P[0].locator('.question-text').inner_text() == qs[0], 'question changée après la pause')
                    pc.reload(); pc.wait_for_selector('text=Reprendre'); pc.get_by_role('button', name=re.compile('Reprendre')).first.click(); pc.wait_for_timeout(400)
                    if 'PAUSE' in pc.inner_text('#app'): pc.get_by_role('button', name='Reprendre').click()
                    pc.wait_for_timeout(500)
                    check(ev('return s.turns.filter(t=>t.got).length') == 1 and step()['name'] == 'tour', 'reprise du tour')
                    P[0].locator('.choice').first.click()
                elif players == 2 and not expired and not cash:  # l'un répond, l'autre laisse filer le temps (vraie attente)
                    expired = True; P[0].locator('.choice').first.click(); P[0].wait_for_selector('text=Les autres terminent'); check(P[0].locator('.choice:not([disabled])').count() == 0, 'réponse modifiable')
                    until(lambda: step()['name'] == 'tour-correction', 'temps écoulé', 26000); check('Temps écoulé' in pc.inner_text('#app'), 'temps écoulé non affiché')
                elif cash and players == 2 and not n['cash']:  # réponse écrite non envoyée : elle part seule à zéro
                    P[0].locator('.cash-input').fill('presque'); P[1].locator('.cash-input').fill('truc'); P[1].locator('.cash-input').press('Enter'); P[1].wait_for_selector('text=Réponse envoyée')
                    check(P[0].locator('.cash-input').input_value() == 'presque', 'saisie effacée par la réponse d’un autre')
                    until(lambda: step()['name'] != 'tour', 'envoi automatique', 26000); check(ev("return s.turns.some(t=>t.typed==='presque')"), 'réponse écrite perdue à zéro')
                else:
                    for ph in reversed(P):
                        if cash: ph.locator('.cash-input').fill('zzz'); ph.get_by_role('button', name='Envoyer ma réponse').click()
                        else: ph.locator('.choice').first.click()
                n['tours'] += 1; n['cash'] += bool(cash)
                if players == 3:
                    here = pc.get_by_role('button', name=re.compile('Joueur 3 : répondre'))
                    pc.wait_for_timeout(300)
                    if here.count():
                        here.click(); shot(pc, '3-pc-repond'); n['ici'] += 1
                        if pc.locator('.cash-input').count(): pc.locator('.cash-input').fill('rien'); pc.get_by_role('button', name='Valider ma réponse').click()
                        else: pc.locator('.choice').first.click()
                until(lambda: step()['name'] != 'tour', 'fin du tour'); continue
            if s['name'] == 'tour-correction':
                pc.wait_for_selector('.tour-result'); check(pc.locator('.tour-result').count() == len(s['turns']), w + ' : corrections'); check(pc.locator('.tour-question').count() == (0 if ev('return !!s.turns[s.step.turns[0]].superCash') else 1), w + ' : correction commune'); hs(pc, 'correction')
                P[0].get_by_role('button', name='Prêt pour la suite').wait_for(); shot(P[0], '4-suite'); shot(pc, '4-pc-correction'); ready(P, 'Prêt pour la suite', w + ' suite')
        print(w, n, flush=True); check(step()['name'] == 'podium' and n['tours'] >= 7, w + ' : partie non terminée'); check(n.get('super') == 1 and ev('return s.meta.scale.join()') == '1,3,5', w + ' : Super Cash joué, barème 1 · 3 · 5'); check(ev('return s.rounds.flatMap(r=>r.proposals).every(k=>k==="quiz-general"||m.app.themeLog[k]>0)'), w + ' : thèmes montrés non mémorisés'); check(players != 3 or n['ici'] >= 7, 'joueur sans téléphone')
        for ph in P: ph.context.close()
    P = start('duel', 2, 2, '{length:3}'); n = dict(tours=0, auto=0, cash=0, aides=0, tb=0); paused = False
    for _ in range(200):
        s = step()
        if s['name'] == 'podium': break
        if s['name'] == 'handoff': ready(P, 'Je suis prêt !', 'duel départ'); continue
        if s['name'] == 'judge': judge(P); continue
        if s['name'] == 'tour':
            n['tours'] += 1; tb = ev('return !!s.turns[s.step.turns[0]].tb')
            if not tb:
                for ph in P: ph.wait_for_selector('text=Quelle aide prenez-vous')
                qs = [ph.locator('.question-text').inner_text() for ph in P]; final = ev('return s.turns[s.step.turns[0]].round===2'); n['finale'] = n.get('finale', 0) + final; check((qs[0] != qs[1]) == final, f'duel : question commune ? finale={final}'); shot(P[0], '5-duel-aide'); shot(pc, '5-pc-duel'); hs(P[1], 'aide')
                check((qs[0] in pc.inner_text('#app')) != final, 'duel : question sur l’écran principal')
                for i, ph in enumerate(P): ph.locator('.choice').nth((n['tours'] + i) % ph.locator('.choice').count()).click(); n['aides'] += 1
                until(lambda: ev('return s.step.turns.every(i=>s.turns[i].aid!=null)'), 'aides reçues')
                if not paused:
                    paused = True; pc.get_by_role('button', name='Pause').click(); P[0].wait_for_selector('text=Partie en pause'); pc.wait_for_timeout(300); pc.get_by_role('button', name='Reprendre').click(); pc.wait_for_timeout(500)
                    check(all(ph.locator('text=Quelle aide').count() == 0 for ph in P), 'aide redemandée après la pause')
            for ph in P:
                ph.locator('.choice:not([disabled]), .cash-input').first.wait_for()
                if ph.locator('.cash-input').count(): n['cash'] += 1; ph.locator('.cash-input').fill('zzz'); ph.locator('.cash-input').press('Enter')
                else: ph.locator('.choice').first.click()
            until(lambda: step()['name'] != 'tour', 'duel : fin du tour'); continue
        if s['name'] == 'tour-correction':
            pc.wait_for_selector('text=/Suite dans/'); shot(pc, '6-pc-duel-correction'); shot(P[1], '6-duel-suite')
            if n['auto'] < 3: until(lambda: step() != s, 'duel : passage automatique', 12500); n['auto'] += 1
            else: ready(P, 'Prêt pour la suite', 'duel suite')
            continue
        if s['name'] == 'tiebreak-intro': n['tb'] += 1
        if s['name'] == 'shifoumi': pc.locator('main button', has_text='Joueur 1').first.click(); pc.wait_for_timeout(200); continue
        if pc.locator('.overlay').count(): pc.wait_for_timeout(400); continue
        if s['name'] == 'pick': pc.locator('main button.choice:not([disabled]), main button.card:not([disabled]), main .stack button:not([disabled])').first.click(); pc.wait_for_timeout(300)
        elif pc.locator('.bottom .btn-primary').count(): pc.locator('.bottom .btn-primary').first.click()
        else: pc.locator('main button:not(.iconbtn):not([disabled])').first.click()
        pc.wait_for_timeout(250)
    print('duel', n, step()['name'], flush=True); check(step()['name'] == 'podium' and n['tours'] >= 15, 'duel : partie non terminée ' + pc.inner_text('#app')[:200])
    for ph in P: ph.context.close()
    for mode, opts in (('apero', '{length:12}'), ('risque', '{length:12}'), ('relais', '{length:1}')):
        P = start(mode, 2, 2, opts); nexts = 0
        for _ in range(400):
            s = step()
            if s['name'] == 'podium' or nexts >= 6: break
            sfx = [ph for ph in P if ph.get_by_role('button', name='Prêt pour la suite').count()]
            if s['name'] in ('correction', 'series-end'): ready(P, 'Prêt pour la suite', mode + ' suite'); nexts += 1; continue
            if s['name'] == 'vote': vote(P); continue
            if s['name'] == 'judge': judge(P); continue
            rdy = [ph for ph in P if ph.get_by_role('button', name='Je suis prêt !').count()]
            act = [ph for ph in P if ph.locator('.choice:not([disabled])').count() or ph.locator('.cash-input').count()]
            if rdy: rdy[0].get_by_role('button', name='Je suis prêt !').click()
            elif act:
                if act[0].locator('.cash-input').count(): act[0].locator('.cash-input').fill('x'); act[0].locator('.cash-input').press('Enter')
                else: act[0].locator('.choice').first.click()
            elif s['name'] not in ('handoff', 'aid', 'question', 'series') and pc.locator('.bottom .btn-primary').count(): pc.locator('.bottom .btn-primary').first.click()
            pc.wait_for_timeout(250)
        print(mode, ': tours enchaînés par « Prêt » =', nexts, step()['name'], flush=True); check(nexts >= (2 if mode == 'relais' else 6), mode + ' : enchaînement')
        for ph in P: ph.context.close()
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else '\n'.join(errors)); sys.exit(bool(errors))
