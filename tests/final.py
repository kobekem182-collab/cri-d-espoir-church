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
    server=subprocess.Popen(['node','tests/serve-build.js' if os.getenv('TEST_BUILD') else 'server.js'],env=env)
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
root='http://localhost:'+port
env.update(PUBLIC_ORIGIN='',ADMIN_NAME='',ADMIN_PASSWORD_HASH='',YOUTUBE_API_KEY='')
def access(secret):
    subprocess.run(['npm','run','access'],input=secret+'\n'+secret+'\n',env=env,text=True,check=True)
access(secrets.token_urlsafe(20))
# Capture only through an isolated pseudo-terminal. Never log the generated password.
import pty, re
master,slave=pty.openpty()
try:
    subprocess.run(['npm','run','access:auto'],stdout=slave,env=env,check=True)
    password=re.search(rb'([A-Za-z0-9_-]{20})\s*$',os.read(master,4096)).group(1).decode()
finally:
    os.close(master)
    os.close(slave)
server=start()
try:
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'))
    page=browser.new_page(viewport={'width':1366,'height':900})
    other=browser.new_page(viewport={'width':390,'height':844},is_mobile=True)
    for tab in (page,other):
        tab.on('pageerror',lambda e:print('JS',e,flush=True))
        tab.on('dialog',lambda d:d.accept())
        tab.set_default_timeout(10000)
        tab.route('https://**/*',lambda route:route.abort())
    def login(tab,name,secret,ok=True):
        tab.goto(root+'/admin/')
        tab.fill('#admin-name',name)
        tab.eval_on_selector('#login-id',"field=>field.value='autofill-ignore'")
        tab.fill('#admin-password',secret)
        tab.press('#admin-password','Enter')
        tab.wait_for_selector('#admin-app' if ok else '#login-error:not(:empty)')
    login(page,'David',password)
    login(other,'Mike',password)
    page.click('[data-section=settings]')
    page.get_by_text('Déconnecter les autres sessions',exact=True).click()
    page.wait_for_timeout(400)
    assert other.request.get(root+'/api/v1/auth/me').status==401
    shot('security')
    new=secrets.token_urlsafe(23)
    for key,val in [('current',password),('password',new),('confirmation',new)]:
        page.fill('#password-change [name='+key+']',val)
    page.click('#password-change button[type=submit]')
    page.wait_for_selector('#login-form')
    login(page,'Mike',password,False)
    server.terminate();server.wait()
    server=start()
    login(page,'Responsable',new)
    print('Accès, révocation, rotation et redémarrage OK',flush=True)
    other.goto(root)
    expect(other.locator('#programs .program5')).to_have_count(6)
    other.locator('#witness summary').click()
    for key,val in [('title','Témoignage de contrôle'),('body','Essai local uniquement')]:
        other.fill('#witness [name='+key+']',val)
    other.check('#witness [name=consent]')
    other.click('#witness-form button')
    expect(other.locator('#witness output')).to_contain_text('attente')
    expect(other.locator('#witness-list article')).to_have_count(0)
    page.click('[data-section=publications]')
    page.locator('#publication-list button:text-is("Publier")').first.click()
    expect(other.locator('#witness-list')).to_contain_text('Témoignage de contrôle')
    print('Témoignage modéré OK',flush=True)
    for n in [31,2]:
        path=tmp.name+'/clip'+str(n)+'.mp4'
        subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=size=144x240:rate=8','-t',str(n),'-c:v','libx264',path],check=True)
        if n==31:
            assert page.request.post(root+'/api/v1/admin/clips',headers={'Origin':root,'Content-Type':'video/mp4'},data=Path(path).read_bytes()).status==422
    page.click('[data-section=publishing]')
    page.set_input_files('#clip',path)
    page.fill('#title-fr','Essai vertical')
    page.fill('#body-fr','Contrôle local')
    page.select_option('#pub-status','published')
    page.get_by_text('Publier maintenant',exact=True).click()
    video=other.locator('#shorts video')
    video.scroll_into_view_if_needed()
    video.evaluate('v=>v.play()')
    other.wait_for_timeout(400)
    assert video.evaluate('v=>v.currentTime>0')
    other.screenshot(path=out/'clip.png')
    other.evaluate("document.querySelector('#shorts').scrollIntoView();window.scrollTo(0,0)")
    other.wait_for_timeout(900)
    assert video.evaluate('v=>v.paused')
    print('Vidéo courte et pause OK',flush=True)
    browser.close()
finally:
 server.terminate();server.wait()
