"""Mise à jour du jeu installé (service worker) : ancienne version → nouvelle, dans le même dossier.
Usage : python3 e2e_maj.py DOSSIER_SERVI ANCIEN NOUVEAU [NOUVEAU_BIS] (le dossier servi contient quiz-party/, port 8790)."""
import sys, shutil, time
from playwright.sync_api import sync_playwright
SRV, OLD, NEW = sys.argv[1], sys.argv[2], sys.argv[3]
BIS = sys.argv[4] if len(sys.argv) > 4 else None
URL = 'http://localhost:8790/quiz-party/'
DST = SRV + '/quiz-party'
def deploy(src):
    # Copie avec des dates de fichiers neuves, comme un vrai dépôt (sinon le serveur répond 304 « non modifié »).
    shutil.rmtree(DST, ignore_errors=True); shutil.copytree(src, DST, copy_function=shutil.copyfile)
def wait_version(page, want, secs=45):
    for _ in range(secs * 2):
        try:
            v = page.evaluate("document.body.innerText.match(/1\\.0\\.0-rc\\.[0-9]+(-test)?/)?.[0]")
            if v == want: return v
        except Exception: pass
        page.wait_for_timeout(500)
    return page.evaluate("document.body.innerText.match(/1\\.0\\.0-rc\\.[0-9]+(-test)?/)?.[0]")
errors = []
with sync_playwright() as p:
    shutil.rmtree('/tmp/prof-maj', ignore_errors=True)
    ctx = p.chromium.launch_persistent_context('/tmp/prof-maj', executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], headless=True)
    page = ctx.new_page()
    deploy(OLD); page.goto(URL); page.wait_for_timeout(5000); page.reload(); page.wait_for_timeout(2000)
    print('installée :', page.evaluate("document.body.innerText.match(/1\\.0\\.0-rc\\.[0-9]+/)?.[0]"))
    deploy(NEW); want = open(NEW + '/js/config.js').read().split("VERSION = '")[1].split("'")[0]
    page.reload(); page.wait_for_timeout(8000); page.reload()
    v = wait_version(page, want); print('après dépôt et 2 rechargements :', v)
    if v != want: errors.append(f'ancienne → nouvelle : {v} au lieu de {want}')
    if BIS:
        want2 = open(BIS + '/js/config.js').read().split("VERSION = '")[1].split("'")[0]
        # 1) à l'accueil : rechargement automatique, sans action
        page.wait_for_timeout(6000); deploy(BIS); page.reload(); v = wait_version(page, want2); print('accueil, nouvelle version suivante :', v)
        if v != want2: errors.append(f'accueil : {v} au lieu de {want2}')
        # 2) hors de l’accueil (écran Catégories, comme pendant une partie) : pas de rechargement, puis rechargement au retour à l'accueil
        deploy(NEW); page.evaluate("import('./js/app.js').then(m=>m.go('categories'))"); page.wait_for_timeout(500)
        scr = page.evaluate("location.href"); page.evaluate("window.__marque = 1")
        page.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())"); page.wait_for_timeout(9000)
        kept = page.evaluate("window.__marque === 1"); print('écran de partie conservé pendant la mise à jour :', kept)
        if not kept: errors.append('rechargement en pleine préparation de partie')
        page.evaluate("import('./js/app.js').then(m=>m.go('home'))"); v = wait_version(page, want); print('retour accueil :', v)
        if v != want: errors.append(f'retour accueil : {v} au lieu de {want}')
    ctx.close()
print('=== AUCUNE ERREUR ===' if not errors else '=== ERREURS ===\n' + '\n'.join(errors))
