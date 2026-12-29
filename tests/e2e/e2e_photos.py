"""Outil tools/photos/index.html (v1.0.0-rc.29), avec des réponses Wikimedia simulées au format relevé le 25 décembre 2026 :
choix, licences refusées, paquet ZIP, puis installation dans une copie du jeu et question « Où est-ce ? » active.
Usage : python3 tests/e2e/e2e_photos.py [http://localhost:8765/quiz-party/]"""
import io, json, os, re, sys, urllib.parse, zipfile
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8765/quiz-party/'
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); errors = []
def check(ok, what):
    if not ok: errors.append(what); print('  ✗', what)
PNG = open(os.path.join(ROOT, 'assets/icons/icon-512.png'), 'rb').read()
def info(title, i=0, lic='CC BY-SA 4.0', artist='<a href="//x">Une <b>Autrice</b></a>', mime='image/jpeg'):
    return {'title': title, 'index': i, 'imageinfo': [{'width': 3000, 'height': 2000, 'mime': mime, 'thumburl': f'https://thumb.wikimedia.org/t/{i}.jpg', 'url': f'https://upload.wikimedia.org/o/{i}.jpg', 'descriptionurl': 'https://commons.wikimedia.org/wiki/File:X.jpg',
        'extmetadata': {'LicenseShortName': {'value': lic}, 'LicenseUrl': {'value': 'https://creativecommons.org/licenses/by-sa/4.0'}, 'Artist': {'value': artist}}}]}
import base64
GIF = base64.b64decode('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==')
def api(route):
    q = urllib.parse.parse_qs(urllib.parse.urlparse(route.request.url).query); H = {'Access-Control-Allow-Origin': '*'}
    if 'pageimages' in q['prop'][0]:
        t = q['titles'][0].split('|'); return route.fulfill(headers=H, json={'query': {'redirects': [{'from': 'Potala', 'to': 'Palais du Potala'}], 'pages': [{'title': 'Palais du Potala' if x == 'Potala' else x, 'pageimage': f"Lead_{x.replace(' ', '_')}.jpg"} for x in t]}})
    if 'titles' in q: return route.fulfill(headers=H, json={'query': {'pages': [info(x.replace('_', ' '), 0, mime='image/gif' if x.endswith('.gif') else 'image/jpeg') for x in q['titles'][0].split('|')]}})
    if 'filemime:gif' in q['gsrsearch'][0]: return route.fulfill(headers=H, json={'query': {'pages': [info('File:G.gif', 1, mime='image/gif'), info('File:H.jpg', 2)]}})
    if 'Potala' in q['gsrsearch'][0]: return route.fulfill(headers=H, json={'batchcomplete': True})
    route.fulfill(headers=H, json={'query': {'pages': [info('File:B.jpg', 2), info('File:A.jpg', 1, 'CC BY-NC 2.0'), info('File:C.jpg', 3, 'CC BY 3.0'), info('File:D.svg', 4, mime='image/svg+xml'), info('File:E.jpg', 5, 'CC BY 4.0', ''), info('File:F.jpg', 6, 'Public domain', '')]}})
def img(route):
    if 'thumb.' in route.request.url and route.request.resource_type == 'fetch': return route.abort() # miniature refusée : l'original prend le relais
    route.fulfill(headers={'Access-Control-Allow-Origin': '*'}, body=PNG, content_type='image/png')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--no-proxy-server'])
    cx = b.new_context(viewport={'width': 1200, 'height': 800}, accept_downloads=True); cx.route('**/w/api.php*', api); cx.route(re.compile('thumb.wikimedia|upload.wikimedia'), img)
    pg = cx.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('file://' + os.path.abspath(os.path.join(ROOT, 'tools/photos/index.html'))) # ouverte par double-clic
    pg.wait_for_selector('#tout:not([disabled])'); check(pg.locator('.card').count() == 94, '94 sujets'); check(pg.locator('h2.serie').count() == 4, 'quatre séries'); check(pg.locator('.card .none').count() == 0, 'une photo partout')
    one = pg.locator('.card').first; check('(1/4)' in one.inner_text(), 'licences NC, SVG et sans auteur écartées : ' + one.inner_text()); check('Une Autrice' in one.inner_text(), 'auteur en texte')
    one.get_by_role('button', name='Garder').click(); one.get_by_role('button', name='Autre image').click(); check(pg.locator('.card.ok').count() == 0, 'autre image : à garder de nouveau')
    pg.locator('#tout').click(); pg.screenshot(path='/tmp/outil-photos.png')
    with pg.expect_download(timeout=60000) as d: pg.locator('#zip').click()
    z = zipfile.ZipFile(d.value.path()); check(z.testzip() is None and len(z.namelist()) == 94 + 14 + 1, f'ZIP {len(z.namelist())}'); m = json.loads(z.read('data/images/photos.json'))
    check(all(x['auteur'] or 'Public' in x['licence'] for x in m['images'].values()), 'crédits'); check(all(z.read(f"data/images/photos/{x['fichier']}")[:2] == b'\xff\xd8' for x in m['images'].values() if not x.get('fixe')), 'JPEG')
    g = [x for x in m['images'].values() if x.get('fixe')]; check(len(g) == 14 and all(x['fichier'].endswith('.gif') and z.read('data/images/photos/' + x['fixe'])[:2] == b'\xff\xd8' for x in g), 'GIF et première image')
    # installation simulée, à partir du contenu réel du ZIP
    c2 = b.new_context(viewport={'width': 390, 'height': 780}, service_workers='block'); c2.route('**/data/images/photos.json', lambda r: r.fulfill(body=z.read('data/images/photos.json'), content_type='application/json')); c2.route('**/data/images/photos/*', lambda r: r.fulfill(body=z.read('data/images/photos/' + r.request.url.split('/')[-1].split('?')[0]), content_type='image/jpeg'))
    g = c2.new_page(); g.on('pageerror', lambda e: errors.append(str(e))); g.goto(URL); g.wait_for_selector('text=Nouvelle soirée')
    n = g.evaluate("import('./js/app.js').then(m=>[m.app.bank.qcm.filter(q=>q.sousTheme==='Où est-ce ?').length,m.app.categories.colById.has('im-lieux'),m.app.categories.colById.has('im-tableaux'),m.app.categories.colById.has('im-animaux'),m.app.bank.qcm.filter(q=>q.image&&q.sousTheme==='Sciences en mouvement').length])"); check(n == [48, True, True, True, 26], f'questions photo actives : {n}')
    b.close()
print('=== AUCUNE ERREUR ===' if not errors else '\n'.join(errors)); sys.exit(bool(errors))
