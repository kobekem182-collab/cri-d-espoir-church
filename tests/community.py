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
 with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or ('/usr/bin/chromium' if not os.getenv('CI') else None))
    context=browser.new_context(reduced_motion='reduce',viewport={'width':390,'height':844})
    context.route('https://**/*',lambda route:route.abort())
    page=context.new_page()
    page.set_default_timeout(5500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda msg:print(msg.text[:140]) if msg.type=='error' and 'ERR_' not in msg.text else None)
    from datetime import date,timedelta
    future=str(date.today()+timedelta(days=10))
    def fill(form,data):
        for k,v in data.items():form.locator('[name="'+k+'"]').fill(v)
    for slug in ['contact','notre-pasteur','evenements','a-propos','bibliotheque','boutique','dons','jeunesse','inscription','medias','genese','podcasts','rediffusions','television','radio']:
        page.goto(root+'/pages/'+slug+'.html')
        if slug=='medias':page.click('#skip-media-intro')
        if slug=='dons':page.click('#enter-donations')
        page.wait_for_selector('.feature5')
        assert page.locator('.feature5').evaluate('async i=>{await i.decode();return i.naturalWidth>0}')
        if slug=='evenements':expect(page.locator('.program5')).to_have_count(6)
        shot(slug)
        page.set_viewport_size({'width':1366,'height':900})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),slug
        if slug in ['contact','notre-pasteur','evenements']:shot(slug+'-bureau')
        page.set_viewport_size({'width':390,'height':844})
        for lang in ['en','zh','hi','fr']:
            page.evaluate('''lang=>{
              const s=document.querySelector('#edition-lang,#languageSelect,#library-language')
              if(s){s.value=lang;s.dispatchEvent(new Event('change',{bubbles:true}))}
              else document.querySelector('[data-about-language="'+lang+'"],[data-donation-language="'+lang+'"],[data-pastor-language="'+lang+'"]').click()
            }''',lang)
            assert page.get_attribute('html','lang')==lang,(slug,lang)
            if slug=='evenements':
                expect(page.locator('.program5 h3').first).to_contain_text(dict(fr='Samuel',en='School',zh='学校',hi='विद्यालय')[lang])
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(slug,lang)
        print('OK',slug,flush=True)
        if slug=='contact':
            for url in ['https://wa.me/243847483721','tel:+243822424958','sms:+243822424958','mailto:cmcridespoir@gmail.com']:
                assert page.locator('a[href="'+url+'"]').count()
            page.locator('#countries button').nth(1).click()
            expect(page.locator('#country-note')).to_contain_text('non confirmée')
            page.locator('#countries button').first.click()
            expect(page.locator('#country-note')).to_contain_text('Kinshasa')
            assert page.locator('#earth').evaluate('c=>c.getContext("2d").getImageData(320,320,1,1).data[3]>0')
            page.locator('.world5').screenshot(path=out/'globe.png')
        if slug in ['contact','notre-pasteur']:
            form=page.locator('[data-inbox]')
            if slug=='notre-pasteur':
                page.click('[data-request=appointment]')
                form.locator('[name=preferredDate]').fill(future)
                form.locator('[name=preferredTime]').select_option('10:00')
            fill(form,dict(name='Test local',email='test@example.org',subject='Test de réception',message='Essai local'))
            form.locator('button').click()
            expect(form.locator('[data-result]')).to_contain_text('reçue')
    page.goto(root+'/admin/')
    page.fill('#admin-name','test')
    page.fill('#admin-password',password)
    page.press('#admin-password','Enter')
    page.wait_for_selector('#admin-app')
    page.set_viewport_size({'width':1366,'height':900})
    page.on('dialog',lambda d:d.accept())
    for area,state in [('mailbox','resolved'),('appointments','rescheduled')]:
        page.click('[data-section='+area+']')
        view=page.locator('#view-'+area)
        expect(view).to_contain_text('Test local')
        view.locator('select').select_option(state)
        if state=='rescheduled':view.locator('[name=replacement]').fill(future+'T11:00')
        view.locator('button').first.click()
        expect(page.locator('#feedback')).to_contain_text('enregistrée')
        shot(area)
    page.click('[data-section=programs]')
    page.click('#view-programs .gold-button')
    form=page.locator('.program-form')
    fill(form,dict(title='Rencontre de test',description='Essai sur base isolée',day=future,start='09:00',end='11:00',place='Kinshasa',reminder='60'))
    form.locator('[name=status]').select_option('published')
    form.locator('[name=frequency]').select_option('weekly')
    form.locator('[name=registration]').check()
    form.locator('input[type=file]').set_input_files('images/eglise-5.jpeg')
    form.locator('img').wait_for()
    shot('administration')
    page.set_viewport_size({'width':360,'height':800})
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.evaluate('window.scrollTo(0,0)')
    shot('admin-mobile')
    page.set_viewport_size({'width':1366,'height':900})
    form.locator('[type=submit]').click()
    expect(page.locator('#view-programs')).to_contain_text('Rencontre de test')
    page.goto(root+'/pages/inscription.html')
    page.click('[data-open-form=eventSection]')
    page.select_option('#eventId',label='Rencontre de test')
    page.fill('#eventPerson','Exemple local')
    page.fill('#eventMail','test@example.org')
    page.click('#eventForm button[type=submit]')
    expect(page.locator('#eventForm .form-message')).to_contain_text('reçue')
    page.goto(root+'/pages/inscription.html')
    page.click('[data-open-form=departmentSection]')
    dept=page.locator('#departmentForm')
    for key,value in dict(memberNumber='ID01',skills='Accueil',fullName='Exemple local',availability='Samedi',motivation='Aide').items():
        dept.locator('[name='+key+']').fill(value)
    dept.locator('select').select_option('protocol')
    dept.locator('[name=confirmInformation]').check()
    dept.locator('[type=submit]').click()
    expect(dept.locator('.form-message')).to_contain_text('reçue')
    page.goto(root+'/pages/bibliotheque.html')
    expect(page.locator('.library-book-card')).to_have_count(6)
    page.locator('.library-order-button').first.click()
    page.select_option('#order-book','book-6')
    page.select_option('#order-country','CD')
    page.select_option('#order-payment',index=1)
    for key,value in dict(name='Test local',email='test@example.org',phone='0000000000',city='Kinshasa',address='Adresse de test').items():page.fill('#order-'+key,value)
    page.check('#order-consent')
    page.click('#library-order-form [type=submit]')
    expect(page.locator('#library-order-message')).to_contain_text('reçue')
    print('Inscription, département et commande OK',flush=True)
    page.goto(root+'/pages/evenements.html')
    card=page.locator('.program5').filter(has_text='Rencontre de test')
    card.locator('summary').click()
    fill(card,dict(name='Test local',email='test@example.org'))
    card.locator('button').click()
    expect(card.locator('[data-result]')).to_contain_text('reçue')
    assert card.locator('img').evaluate('async i=>{await i.decode();return i.naturalWidth>0}')
    page.goto(root+'/admin/')
    page.click('[data-section=locations]')
    angola=page.locator('#view-locations form').filter(has_text='Angola')
    angola.locator('input[name=confirmed]').check()
    angola.locator('input[name=note]').fill('Implantation de test')
    angola.locator('button').click()
    expect(page.locator('#feedback')).to_contain_text('enregistrée')
    page.goto(root+'/pages/contact.html')
    page.locator('#countries button').nth(1).click()
    expect(page.locator('#country-note')).to_contain_text('Implantation de test')
    assert not errors,errors
    print('OK community')
finally:
 server.terminate()
 server.wait()
