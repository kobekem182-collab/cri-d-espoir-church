"""Run from the repository root with Python Playwright and Chromium installed."""
import os, subprocess, secrets, socket, tempfile, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

password=secrets.token_urlsafe(32)
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=str(sock.getsockname()[1])
root='http://127.0.0.1:'+port
tmp=tempfile.TemporaryDirectory()
env=dict(os.environ,PORT=port,ADMIN_NAME='test',NODE_ENV='test',PUBLIC_ORIGIN=root,
         DATABASE_PATH=tmp.name+'/app.sqlite',VAPID_PRIVATE_KEY='',VAPID_SUBJECT='',VAPID_PUBLIC_KEY='',
         ADMIN_PASSWORD_HASH=subprocess.check_output(['node','backend/password.js'],input=password,text=True).strip())
def start():
    server=subprocess.Popen(['node','server.js'],env=env)
    for _ in range(50):
        try:
            urllib.request.urlopen(root+'/api/v1/health').close()
            return server
        except OSError:
            time.sleep(.1)
    server.terminate()
    raise RuntimeError('server')
out=Path(os.getenv('CAPTURES',tmp.name))
out.mkdir(exist_ok=True,parents=True)
def shot(name):
    page.screenshot(path=out/(name+'.png'))
server=start()
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium')
    context=browser.new_context(reduced_motion='reduce',viewport={'width':390,'height':844})
    context.route('https://**/*',lambda route:route.abort())
    page=context.new_page()
    page.set_default_timeout(5500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg:print(msg.text[:140]) if msg.type=='error' and 'ERR_' not in msg.text else None)
    page.goto(root)
    page.evaluate('Promise.race([navigator.serviceWorker.ready.then(()=>true),new Promise((_,reject)=>setTimeout(()=>reject(Error("SW timeout")),12000))])')
    expect(page.locator('.app-saved')).to_have_text('Pages enregistrées')
    assert page.evaluate('!!navigator.serviceWorker.controller')
    manifest=page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())")
    assert manifest['display']=='standalone'
    for icon in manifest['icons']:
        assert page.evaluate('async src=>{const i=new Image();i.src=src;await i.decode();return i.width}',icon['src'])==int(icon['sizes'].split('x')[0])
    shot('accueil')
    page.set_viewport_size({"width":1440,"height":950})
    shot("ordinateur")
    page.set_viewport_size({"width":390,"height":844})
    page.click('.app-open')
    shot('application')
    page.click('.app-close')
    page.click('#menu-toggle')
    page.keyboard.press('Escape')
    assert not page.is_visible('#main-nav')
    page.click('#slide-next')
    assert page.inner_text('#hero-counter').startswith('02')
    for lang in ['en','hi','zh','fr']:
        page.select_option('#language-select',lang)
        page.reload()
        assert page.get_attribute('html','lang')==lang
    context.set_offline(True)
    page.reload()
    page.wait_for_selector('.is-offline')
    shot('hors-connexion')
    for f in Path('pages').glob('*.html'):
        page.goto(root+'/'+str(f))
        assert page.evaluate('Array.from(document.images).filter(i=>i.src.startsWith(location.origin)).every(i=>i.loading==="lazy"||i.naturalWidth>0)'),f
        assert page.is_visible('.is-offline') or page.locator('.is-offline').count()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),f
    context.set_offline(False)
    page.goto(root+'/pages/inscription.html')
    for key in page.locator('[data-open-form]').evaluate_all('els=>els.map(e=>e.dataset.openForm)'):
        page.click('[data-open-form="'+key+'"]')
        page.wait_for_selector('#'+key)
        page.reload()
    page.set_viewport_size({'width':1366,'height':900})
    page.goto(root+'/pages/medias.html')
    page.click('#skip-media-intro')
    page.wait_for_selector('#media-main')
    assert page.locator('a[href="https://youtube.com/@cridespoirchurch"]').count()==2
    page.wait_for_timeout(500)
    shot('youtube')
    page.goto(root+'/admin/')
    page.fill('#admin-name','test')
    page.fill('#admin-password',password)
    page.press('#admin-password','Enter')
    page.wait_for_selector('#admin-app')
    shot('administration')
    page.click('[data-go="publishing"]')
    for lang in ['fr','en','zh','hi']:
        page.click('[data-lang="'+lang+'"]')
        page.fill('#title-'+lang,'Test '+lang)
        page.fill('#body-'+lang,'Test')
    page.select_option('#pub-status','published')
    page.click('#publication-form [type=submit]')
    expect(page.locator('#total-count')).to_have_text('1')
    server.terminate()
    server.wait()
    server=start()
    page.reload()
    page.wait_for_selector('#admin-app')
    assert page.inner_text('#total-count')=='1'
    other=browser.new_page()
    other.goto(root)
    other.wait_for_selector('#church-feed article')
    assert other.inner_text('#church-feed h3')=='Test fr'
    page.click('#logout-button')
    page.wait_for_selector('#login-screen')
    keys=page.evaluate('async()=> (await Promise.all((await caches.keys()).map(async k=>(await (await caches.open(k)).keys()).map(r=>r.url)))).flat()')
    assert keys and not any('/admin/' in k or '/api/' in k for k in keys)
    assert not errors,errors
    print('OK',len(keys),'public cached resources')
    browser.close()
finally:
 server.terminate()
 server.wait()
