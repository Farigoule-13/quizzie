"""Questions avec image (v1.0.0-rc.29). Tous les modes sur un appareil, à 320, 390 et 1366 px : la bonne image, visible avec
les quatre choix, agrandissement, correction ; réglage « Aucune » ; photo installée, puis hors ligne.
Avec l'adresse d'un relais local en second argument : pupitres (tour par tour, en même temps, Grand Pari) et Tous en scène.
Usage : python3 tests/e2e/e2e_images.py [http://localhost:8765/quiz-party/] [http://localhost:8799/]"""
import os, re, sys
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
RELAIS = sys.argv[2] if len(sys.argv) > 2 else None
OUT = '/tmp/shots-images'; os.makedirs(OUT, exist_ok=True); errors = []
def check(ok, what):
    if not ok: errors.append(what); print('  ✗', what, flush=True)
JPEG = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AR//Z'
START = """const d=m.startDraftFromSoiree();d.mode='%s';d.config='solo';const n=%d;while(d.people.length<n)d.people.push({id:'x'+d.people.length,name:''});d.people=d.people.slice(0,n);d.express=true;d.difficulty='melange';d.pick={how:'mix',keys:['col:im-tout']};%s;await m.startGame({allowSeen:true});"""
SCHOOL = "m.setDraftSchool(d,{classe:'%s'})"
# question en cours : son image, d'après l'état du jeu
WANT = """const s=m.app.game.state,st=s.step,b=m.bankOf(s);let id=null;
 if(st.turn!=null)id=s.turns[st.turn].qid;else if(st.n!=null&&s.questions)id=s.questions[st.n].qid;else if(st.s!=null){const x=s.series[st.s];id=x.ids[x.answers.length]}
 const q=b.byId.get(id);return {step:st.name,image:q?.image??null,text:q?.question,sol:q?.choix[q.solution],mode:s.meta.mode}"""
FIT = """()=>{const v=innerHeight,im=document.querySelector('.q-image:not(.small) img');const c=[...document.querySelectorAll('.choices .choice')];
 return {im:im?[im.getBoundingClientRect().width,im.getBoundingClientRect().height,im.naturalWidth]:null,last:c.length?c.at(-1).getBoundingClientRect().bottom+scrollY:0,v,h:document.documentElement.scrollWidth<=innerWidth}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    def page(url, w, h, label, **kw):
        pg = b.new_context(viewport={'width': w, 'height': h}, locale='fr-FR', reduced_motion='reduce', **kw).new_page(); pg.set_default_timeout(6000)
        pg.on('pageerror', lambda e: errors.append(f'[{label}] {e}')); pg.on('console', lambda m: errors.append(f'[{label}] {m.text}') if m.type == 'error' else None)
        pg.goto(url); return pg
    ev = lambda pg, js: pg.evaluate("async()=>{const m=await import('./js/app.js');" + js + '}')
    MODES = [('apero', 2, ''), ('risque', 2, ''), ('roulette', 2, "d.opts={roulette:{format:[1,1,1],length:2}}"), ('relais', 2, ''), ('grandpari', 3, ''), ('duel', 2, ''), ('fauteuil', 3, ''), ('scolaire', 2, SCHOOL % '3e'), ('scolaire-cash', 2, SCHOOL % 'prepa')]
    for w, h in ((320, 640), (390, 780), (1366, 768)):
        pg = page(URL, w, h, str(w)); pg.wait_for_selector('text=Nouvelle soirée'); ev(pg, 'await m.ensureSoiree();' + ("await m.saveSettings({display:'pc'});" if w > 900 else ''))
        for mode, n, extra in MODES:
            if mode.startswith('scolaire'): ev(pg, "m.app.school.imageShare=m.app.schoolCash.imageShare=1")
            ev(pg, START % (mode, n, extra) + "m.app.settings.reduceMotion=true;m.app.screen='game';m.app.render()")
            shown = 0; steps = set(); over = 0
            for _ in range(90):
                if ev(pg, "return m.app.screen!=='game'||m.app.game.state.step.name==='podium'"): break
                q = ev(pg, WANT); steps.add(q['step'])
                if q['image'] and q['step'] in ('question', 'aid', 'series', 'gp-read', 'gp-jokers', 'gp-think', 'gp-grid'):
                    big = pg.locator('.q-image:not(.small)')
                    if big.count():
                        check(big.get_attribute('data-image') == q['image'], f'{mode} {w} : mauvaise image')
                        pg.wait_for_function("()=>{const i=document.querySelector('.q-image img');return i&&i.complete&&i.naturalWidth}")
                        f = pg.evaluate(FIT); shown += 1
                        check(f['im'][2] > 0 and max(f['im'][:2]) >= 60 and min(f['im'][:2]) >= 28, f'{mode} {w} : image trop petite {f}'); check(f['h'], f'{mode} {w} : défilement horizontal')
                        check(pg.locator('body').inner_text().find('⟦') < 0, f'{mode} : repère visible')
                        if f['last'] > f['v']: over += 1
                        if shown == 1:
                            pg.screenshot(path=f'{OUT}/{mode}-{w}.png')
                            big.click(); pg.wait_for_selector('.img-zoom'); pg.screenshot(path=f'{OUT}/zoom-{w}.png') if mode == 'apero' else None
                            pg.keyboard.press('Escape'); check(pg.locator('.img-zoom').count() == 0, 'fermeture du zoom')
                if q['step'] in ('correction', 'series-end', 'gp-reveal', 'gp-correction') and f'{mode}-c' not in steps:
                    steps.add(f'{mode}-c'); check(pg.locator('.q-image.small').count() >= 1, f'{mode} : vignette de correction'); pg.screenshot(path=f'{OUT}/{mode}-correction-{w}.png')
                # avancer : première action utile de l'écran
                if pg.locator('input.cash-input').count(): pg.locator('input.cash-input').fill(q['sol'] or 'x'); pg.get_by_role('button', name='Valider ma réponse').click(); continue
                done = False
                for sel in ('.choices button.choice:not([disabled])', '.stack > button.choice:not([disabled])', '.btn-ok', '.bottom .btn-primary:not([disabled])', '.btn-primary:not([disabled])', '.vote-row button:not([disabled])', '.bottom .btn:not([disabled])'):
                    if pg.locator(sel).count(): pg.locator(sel).first.click(); done = True; break
                pg.wait_for_timeout(20)
                if not done: break
                if shown >= 8 and f'{mode}-c' in steps: break
            check(shown >= 1, f'{mode} {w} : aucune image vue ({steps})')
            print(f'{w} {mode:14} images {shown}, choix sous le pli {over}', flush=True)
            ev(pg, 'await m.abandonGame();')
        pg.context.close()
    # réglage, crédits, thèmes à la carte
    pg = page(URL, 320, 640, 'réglages'); pg.wait_for_selector('text=Nouvelle soirée'); ev(pg, "await m.ensureSoiree();m.go('settings')")
    g = pg.get_by_role('group', name='Questions avec image'); g.scroll_into_view_if_needed(); pg.screenshot(path=f'{OUT}/reglage.png')
    n0 = ev(pg, 'return m.app.bank.size'); g.get_by_role('button', name='Aucune').click(); pg.wait_for_timeout(500); n1 = ev(pg, 'return m.app.bank.size'); check(n0 - n1 == ev(pg, 'return [...m.app.bank.byId.values()].filter(q=>q.image).length') and n1 < n0, f'Aucune : {n0} → {n1}')
    g = pg.get_by_role('group', name='Questions avec image'); check(all(x.bounding_box()['height'] >= 48 for x in g.get_by_role('button').all()), 'boutons de 48 px'); g.get_by_role('button', name='Beaucoup').click(); pg.wait_for_timeout(500); check(ev(pg, 'return m.app.bank.imageShare') == 0.3, 'Beaucoup')
    pg.reload(); pg.wait_for_selector('text=Nouvelle soirée'); check(ev(pg, 'return m.app.settings.images') == 'beaucoup', 'réglage conservé')
    ev(pg, "m.go('credits')"); check(pg.get_by_text('flag-icons').count() == 1, 'crédits')
    ev(pg, "m.startDraftFromSoiree();m.go('carte',{back:'mode'})"); check(pg.get_by_text('En images').count() >= 1, 'rubrique « En images »'); pg.screenshot(path=f'{OUT}/carte.png')
    # dessin animé (rc.30) : figer, reprendre ; « Réduire les animations » le fige d'emblée
    r = ev(pg, "const i=await import('./js/ui/image.js');const id=[...m.app.images.values()].find(x=>x.anime).id;await m.saveSettings({reduceMotion:false});document.body.prepend(i.qImage(id));return id")
    calm = 'animate' not in pg.locator('.q-image img').first.get_attribute('src'); check(calm, 'téléphone en « réduire les animations » : dessin fixe')
    pg.locator('.q-image').first.click(); pg.get_by_role('button', name='▶ Animer').click(); check('animate' in pg.locator('.img-zoom img').get_attribute('src'), 'animation relancée')
    pg.get_by_role('button', name='⏸ Figer').click(); check('animate' not in pg.locator('.img-zoom img').get_attribute('src'), 'animation figée'); pg.screenshot(path=f'{OUT}/anime.png'); pg.get_by_role('button', name='Fermer').click(); check(pg.locator('.img-zoom').count() == 0, 'zoom fermé')
    pg.context.close()
    # photo installée (fichiers simulés), crédit à la correction seulement, puis hors ligne
    cx = b.new_context(viewport={'width': 390, 'height': 780}); pid = 'ph-' + re.search(r'"ph-(\w+)"', open(os.path.join(os.path.dirname(__file__), '../../tools/photos/lieux.js')).read()).group(1)
    import base64, json
    cx.route('**/data/images/photos.json', lambda r: r.fulfill(json={'images': {pid: {'fichier': pid + '.jpg', 'v': '1', 'auteur': 'Auteur Test', 'licence': 'CC BY 4.0', 'source': 'https://commons.wikimedia.org/'}}}))
    cx.route('**/data/images/photos/*.jpg*', lambda r: r.fulfill(body=base64.b64decode(JPEG), content_type='image/jpeg'))
    pg = cx.new_page(); pg.goto(URL); pg.wait_for_selector('text=Nouvelle soirée')
    r = ev(pg, f"const q=[...m.app.bank.byId.values()].filter(q=>q.image?.startsWith('ph-'));const i=await import('./js/ui/image.js');document.body.append(i.qImage(q[0]),i.qImage(q[0],{{small:true}}));return {{n:q.length,id:q[0].image}}")
    check(r['n'] == 1 and r['id'] == pid, f'photo : une seule question active {r}'); check(pg.get_by_text('Image : Auteur Test · CC BY 4.0').count() == 1, 'crédit, à la correction seulement')
    cx.close()
    pg = page(URL, 390, 780, 'hors ligne'); pg.wait_for_selector('text=Nouvelle soirée'); n = ev(pg, 'return m.app.images.size'); pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); pg.wait_for_timeout(3000); pg.context.set_offline(True); pg.reload(); pg.wait_for_selector('text=Nouvelle soirée'); check(ev(pg, 'return m.app.images.size') == n > 200, 'dessins hors ligne'); pg.context.close()
    if RELAIS:
        for mode, n in (('apero', 2), ('roulette', 2), ('grandpari', 2), ('relais', 2), ('duel', 2)):
            pc = page(RELAIS, 1280, 760, 'PC ' + mode); pc.wait_for_selector('text=Nouvelle soirée')
            ev(pc, 'await m.ensureSoiree();' + START % (mode, n, "d.opts={roulette:{format:[1,1,1],length:2}}") + "m.app.screen='game';const P=await import('./js/live/pads.js');await P.openPads({units:m.app.game.state.meta.units,gameId:m.app.game.state.meta.gameId,title:m.app.game.state.meta.mode==='grandpari'?'Le Grand Pari':'Quiz'});m.app.render()")
            code = ev(pc, 'return m.app.pads.code'); phones = []
            for i in range(n):
                ph = page(f'{RELAIS}?banc={code}', 390 if i else 320, 740, f'tél {i} {mode}'); ph.wait_for_selector('text=Qui êtes-vous ?'); ph.locator('.stack button').nth(i).click(); phones.append(ph)
            pc.wait_for_timeout(500); got = 0
            for _ in range(40):
                for i, ph in enumerate(phones):
                    ph.wait_for_timeout(60); check('⟦' not in ph.locator('body').inner_text(), f'{mode} : repère visible sur le téléphone')
                    if ph.locator('.q-image img').count():
                        got += 1; want = ev(pc, "const v=m.app.pads.view.q,mark=/⟦(.+)⟧/;return [v.text,...(v.parts??[]).map(p=>p?.text)].map(t=>mark.exec(t??'')?.[1])")
                        im = ph.locator('.q-image').first.get_attribute('data-image'); check(im in want or ph.locator('.choice.is-ok').count(), f'{mode} téléphone {i} : {im} hors de {want}'); check(ph.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{mode} téléphone : défilement')
                        if got == 1: ph.screenshot(path=f'{OUT}/tel-{mode}.png')
                    for sel in ('.cash-input', '.choices button:not([disabled])', '.bottom .btn-primary'):
                        if ph.locator(sel).count():
                            try:
                                if sel == '.cash-input': ph.locator(sel).fill('test', timeout=800); ph.get_by_role('button', name='Envoyer ma réponse').click(timeout=800)
                                else: ph.locator(sel).first.click(timeout=800)
                            except Exception: pass
                            break
                if got >= 4: break
                if mode in ('grandpari', 'duel') or not pc.locator('.spotlight').count():
                    x = pc.locator('.bottom .btn-primary:not([disabled]), .vote-row button')
                    if x.count():
                        try: x.first.click(timeout=800)
                        except Exception: pass
                if pc.get_by_text('Lancer les questions').count(): pc.get_by_text('Lancer les questions').click()
            check(got >= 1, f'{mode} : aucune image sur les téléphones'); print('pupitres', mode, 'images', got, flush=True)
            for x in (pc, *phones): x.context.close()
        # Tous en scène : l'hôte ne tire que des questions images
        host = page(RELAIS, 390, 780, 'hôte'); host.wait_for_selector('text=Nouvelle soirée')
        ev(host, "await m.ensureSoiree();const d=m.startDraftFromSoiree();d.mode='scene';d.config='solo';d.people=d.people.slice(0,2);d.express=true;d.difficulty='melange';m.app.bank.imageShare=1;const S=await import('./js/live/session.js');await m.commitDraft();await S.createLive(d);m.go('live')")
        host.wait_for_function("()=>import('./js/app.js').then(m=>!!m.app.live?.view)"); code = ev(host, 'return m.app.live.code'); g = page(f'{RELAIS}?salon={code}', 320, 700, 'invité'); g.wait_for_function("()=>import('./js/app.js').then(m=>!!m.app.live?.view)")
        for i, x in enumerate((host, g)): x.evaluate(f"async()=>{{(await import('./js/live/session.js')).sendLive({{type:'join',unit:{i}}})}}")
        host.wait_for_timeout(600); got = 0
        for _ in range(60):
            for x in (host, g):
                x.wait_for_timeout(120); check('⟦' not in x.locator('body').inner_text(), 'Tous en scène : repère visible')
                if x.locator('.q-image:not(.small) img').count():
                    got += 1; ids = [y.locator('.q-image').first.get_attribute('data-image') if y.locator('.q-image').count() else None for y in (host, g)]; check(None in ids or ids[0] == ids[1], f'Tous en scène : images différentes {ids}')
                    if got == 1: x.screenshot(path=f'{OUT}/scene.png')
                for sel in ('.choices button.choice:not([disabled])', '.vote-row button:not([disabled])', '.bottom .btn-primary:not([disabled])', 'button:has-text("Pas de joker")', '.live button.card:not([disabled])', '.live .stack button.btn:not([disabled])'):
                    if x.locator(sel).count():
                        try: x.locator(sel).first.click(timeout=600)
                        except Exception: pass
                        break
            if got >= 4: break
        check(got >= 2, 'Tous en scène : aucune image'); print('Tous en scène, images', got, '·', host.evaluate("import('./js/app.js').then(m=>m.app.live.view.phase)"))
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else '\n'.join(dict.fromkeys(errors))); sys.exit(bool(errors))
