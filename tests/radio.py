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
server=start()
try:
 import wave, math, struct
 mic=tmp.name+'/tone.wav'
 with wave.open(mic,'wb') as f:
    f.setparams((1,2,48000,0,'NONE',''))
    f.writeframes(b''.join(struct.pack('<h',int(14000*math.sin(2*math.pi*440*i/48000))) for i in range(48000))*20)
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+mic])
    page=browser.new_page(viewport={'width':1366,'height':900})
    ear=browser.new_page(viewport={'width':390,'height':844},is_mobile=True)
    for tab in [page,ear]:
        tab.set_default_timeout(9000)
        tab.on('pageerror',lambda e: print('JS ERROR',e.stack,flush=True))
        tab.on('response',lambda r: print(r.status,r.url,flush=True) if r.status>=400 and '/api/' in r.url else None)
        tab.route('https://**/*',lambda r:r.abort())
    def dialog(d):
        print(d.message,flush=True)
        d.accept()
    page.on('dialog',dialog)
    ear.add_init_script("""const connect=GainNode.prototype.connect;GainNode.prototype.connect=function(...args){
    const a=this.context.createAnalyser();a.fftSize=4096;connect.call(this,a);
    window.hz=()=>{const data=new Float32Array(a.frequencyBinCount);a.getFloatFrequencyData(data);
    const max=Math.max(...data);return max>-60?data.indexOf(max)*this.context.sampleRate/a.fftSize:0};
    return connect.apply(this,args)}""")
    ear.goto(root+'/pages/podcasts.html')
    page.goto(root+'/admin/')
    page.fill('#admin-name','test')
    page.fill('#admin-password',password)
    page.press('#admin-password','Enter')
    podcast=os.getenv('PODCAST')=='1'
    section='podcasts' if podcast else 'studio'
    page.click(f'[data-section={section}]')
    panel=page.locator('#view-'+section)
    panel.locator('form input').nth(0).fill('Essai local · 440 Hz')
    panel.locator('form input').nth(1).fill('Contrôle du signal')
    panel.locator('[type=checkbox]').check()
    def click(label):panel.get_by_role('button',name=label,exact=True).first.click()
    if podcast: click('Lancer le direct et enregistrer')
    else:
        click('Autoriser / tester le micro')
        expect(panel.locator('output')).to_contain_text('prêt')
        click('Démarrer le direct')
    ear.get_by_text('Écouter le direct',exact=False).first.click()
    for _ in range(80):
        if ear.evaluate('window.hz && Math.abs(hz()-440)<18'):break
        ear.wait_for_timeout(100)
    else: raise AssertionError(ear.evaluate('window.hz?.()'))
    print('Signal reçu',ear.evaluate('hz()'),flush=True)
    expect(ear.locator(".airbox output").first).to_contain_text("1 auditeur",timeout=9000)
    ear.locator(".airbox").first.scroll_into_view_if_needed()
    ear.screenshot(path=out/"auditeur.png")
    if podcast:
        gain=panel.locator('input[type=range]').first
        for target in [0,100]:
            gain.fill(str(target))
            for _ in range(60):
                ear.wait_for_timeout(100)
                if ear.evaluate('hz()===0' if not target else 'Math.abs(hz()-440)<18'):break
            else: raise AssertionError(target)
        print('Volume vérifié',flush=True)
    if podcast: expect(panel.get_by_text("Lancer le direct et enregistrer",exact=True)).to_be_hidden()
    shot('studio')
    page.set_viewport_size({'width':390,'height':844})
    panel.scroll_into_view_if_needed()
    panel.locator(".voice-panel").evaluate("e=>e.scrollIntoView({block: 'start'})")
    page.wait_for_timeout(400)
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    shot('studio-mobile')
    assert ear.evaluate('document.documentElement.scrollWidth<=innerWidth')
    click('Arrêter le direct')
    expect(ear.locator('.airbox').first).to_be_empty(timeout=10000)
    expect(panel.locator('audio')).to_have_count(1)
    assert not ear.request.get(root+'/api/v1/broadcasts').json()['items']
    click('Publier')
    def replay():
        ear.wait_for_selector('.airgrid audio')
        ear.eval_on_selector('.airgrid article:has-text("440 Hz") audio','a=>a.play()')
        ear.wait_for_timeout(400)
        assert ear.eval_on_selector('.airgrid article:has-text("440 Hz") audio',"a=>a.currentTime>0.1")
        ear.locator(".airgrid").scroll_into_view_if_needed()
        ear.screenshot(path=out/'replay.png')
    replay()
    ear.eval_on_selector('.airgrid article:has-text("440 Hz") audio',"a=>a.pause()")
    if not podcast:
        panel.locator('[type=checkbox]').check()
        panel.locator("form input").nth(0).fill("Import isolé")
        panel.locator("input[accept*=audio]").set_input_files(mic)
        click("Importer le podcast")
        expect(panel.locator("audio")).to_have_count(2)
        panel.get_by_role("button",name="Publier",exact=True).first.click()
        expect(ear.locator(".airgrid")).to_contain_text("Import isolé")
        page.set_viewport_size({"width":1366,"height":900})
        page.click("[data-section=television]")
        expect(page.locator("#view-television")).to_contain_text("@cridespoirchurch")
        page.locator("#view-television form input").first.fill("Préparation locale")
        page.locator("#view-television button").first.click()
        expect(page.locator("#view-television article")).to_contain_text("Préparation locale")
        shot("television")
    page.close()
    ear.goto('about:blank')
    server.terminate();server.wait()
    server=start()
    ear.goto(root+'/pages/podcasts.html')
    replay()
    ear.eval_on_selector('.airgrid article:has-text("440 Hz") audio',"a=>a.pause()")
    with wave.open(str(min(Path(tmp.name).glob('broadcasts/*.wav'),key=lambda p:p.stat().st_size))) as recording:
        assert recording.getnframes()>8000
        print('WAV',recording.getnframes()/recording.getframerate(),flush=True)
    browser.close()
finally:
 server.terminate();server.wait()
