"""Exercise the live carousel in an isolated Chromium context."""
from playwright.sync_api import expect


def check_cinema(browser,root,out):
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    page=context.new_page()
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto(root)
    scene=page.locator("#cinema")
    cards=scene.locator(".film-strip button")
    expect(cards).to_have_count(5)
    assert not any(cards.all_text_contents())
    assert not any(c.isdigit() for c in scene.inner_text())
    def current(n):
        expect(scene.locator(".film-bg")).to_have_count(1,timeout=14000)
        expect(scene.locator(".film-bg")).to_have_attribute("src",f"/images/eglise-{n}.jpeg",timeout=14000)
    current(3)
    scene.screenshot(path=out/"scene.png")
    # Allow the first transition to start without interacting.
    expect(scene.locator(".film-bg").last).to_have_attribute("src","/images/eglise-1.jpeg",timeout=15000)
    current(1)
    page.click("#slide-pause")
    page.click("#slide-prev")
    current(3)
    page.click("#slide-prev")
    current(5)
    page.click("#slide-next")
    current(3)
    cards.nth(1).tap()
    expect(scene.locator(".film-bg")).to_have_count(2,timeout=2000)
    values=scene.evaluate("""root=>{
        const photo=root.querySelectorAll('.film-bg')[1],anim=photo.getAnimations()[0]
        anim.pause()
        return [.01,.44,.99].map(n=>{
          anim.currentTime=n*anim.effect.getTiming().duration
          const {width,height}=photo.getBoundingClientRect()
          return [width,height]
        })
    }""")
    assert all(values[0][i]<values[1][i]<values[2][i] for i in (0,1))
    page.evaluate("document.querySelectorAll('.film-bg')[1].getAnimations()[0].currentTime=570")
    page.screenshot(path=out/"transition.png")
    page.evaluate("document.querySelectorAll('.film-bg')[1].getAnimations()[0].play()")
    current(4)
    client=context.new_cdp_session(page)
    for kind,x in [('touchStart',310),('touchMove',145),('touchEnd',None)]:
        client.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[] if not x else [{"x":x,"y":290}]})
    current(2)
    for w,h in [(320,568),(360,740),(768,1024),(844,390),(1440,900)]:
        page.set_viewport_size({"width":w,"height":h})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert scene.locator('.mission').bounding_box()['x']>=0
        assert cards.last.bounding_box()['x']+cards.last.bounding_box()['width']<=w
    assert not errors,errors
    print("Automatic, loop, selection, touch, size progression",values,flush=True)
    context.close()
