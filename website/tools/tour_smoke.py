"""Browser regression for the production site. Run against vite preview with Playwright."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = os.getenv('TOUR_URL', 'http://127.0.0.1:4174/')
artifacts = os.getenv('TOUR_SCREENSHOTS')
chrome = os.getenv('CHROMIUM_PATH')
errors = []

def browser(p, webgl=True):
    args = ['--no-zygote','--disable-gpu-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
    if not webgl:
        args.append('--disable-webgl')
    return p.chromium.launch(executable_path=chrome, args=args)

def screen(pg, name):
    if artifacts:
        pg.screenshot(path=str(Path(artifacts)/(name+'.jpg')),quality=90,animations='disabled')

def setup(b, mobile=False):
    pg = b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1366,'height':831},
                    has_touch=mobile, is_mobile=mobile, device_scale_factor=1, reduced_motion='reduce')
    pg.set_default_timeout(60000)
    pg.on('pageerror', lambda error:errors.append(str(error)))
    pg.on('response', lambda res:errors.append(str(res.status)+' '+res.url) if res.status>=400 else None)
    pg.goto(url+'?dev=type-a1-3d',wait_until='domcontentloaded')
    pg.wait_for_selector('h1')
    return pg

def ready(pg, modal=False):
    pg.wait_for_selector(('dialog ' if modal else '.tour-frame ')+'.tour-stage[data-state=ready] canvas')
    pg.wait_for_timeout(300)

def go(pg, id):
    pg.locator('#'+id).evaluate("el=>el.scrollIntoView({behavior:'instant'})")
    pg.wait_for_timeout(150)

def level(pg, label):
    pg.locator('.tour-select').click()
    pg.locator('.tour-top .tour-dropdown button').filter(has_text=label).first.click()
    expect(pg.locator('.tour-select')).to_have_text(label)
    ready(pg)

def room(pg, id):
    pg.locator('[data-pin="'+id+'"]').click()
    ready(pg, True)

def check_links(pg):
    missing = pg.evaluate("""() => [...document.links].filter(a=>a.hash && !document.getElementById(a.hash.slice(1))).map(a=>a.hash)""")
    assert not missing, missing
    for pdf in set(pg.evaluate("() => [...document.links].filter(a=>a.href.endsWith('.pdf')).map(a=>a.href)")):
        res=pg.request.get(pdf)
        assert res.ok and res.body().startswith(b'%PDF'),pdf

def test_desktop(b):
    pg = setup(b)
    el = pg.locator
    check_links(pg)
    pg.evaluate("document.fonts.ready")
    screen(pg,'home')
    el('.watch').click()
    pg.wait_for_function("document.querySelector('.pnr-film video').currentTime>0")
    el('[aria-label="Close film"]').click()
    assert pg.evaluate("document.querySelector('.pnr-film video').paused")
    el('[data-floor="06"]').hover()
    expect(el('.hero-floor-preview')).to_contain_text('Floor 06')
    screen(pg,'hover')
    el('[data-floor="06"]').click()
    ready(pg)
    expect(el('.tour-select')).to_have_text('Floor 06')
    print('Film, PDF links, navigation anchors and hero selection passed')
    el('[aria-label="Back to tower"]').click()
    ready(pg)
    pg.emulate_media(reduced_motion='no-preference')
    # Start a fresh viewer with full motion to test raycasting and the lift animation.
    pg.reload(wait_until='domcontentloaded')
    go(pg,'simulator')
    ready(pg)
    canvas=el('.tour-frame canvas')
    canvas.hover()
    expect(el('.tour-float')).to_be_visible()
    label=el('.tour-float strong').inner_text()
    canvas.click()
    expect(el('.tour-select')).to_have_text(label,timeout=45000)
    ready(pg)
    pg.wait_for_timeout(850)
    print('Animated tower selection passed',label)
    pg.close()
    pg=setup(b)
    el=pg.locator
    el('.hero-ctas .pearl').click()
    ready(pg)
    screen(pg,'tower-prod')
    for label in ['Basement','Ground Floor']+['Floor %02d'%i for i in range(1,13)]+['Terrace Level']:
        level(pg,label)
        assert el('.tour-pin').count()>0
        pdf=pg.request.get(url.rstrip('/')+el('.tour-links a').get_attribute('href'))
        assert pdf.ok and pdf.body().startswith(b'%PDF')
        if label in ('Floor 01','Floor 04','Floor 12','Terrace Level','Ground Floor','Basement'):
            screen(pg,label.lower().replace(' ','-'))
        if label=='Floor 01':
            el('[data-pin="a-level-1"]').click()
            ready(pg)
            assert el('.tour-plan-bar select').input_value()=='a-level-1'
            assert el('.tour-pin').count()==16
        print(label,'loaded')
    pg.close()

def test_rooms(b):
    pg=setup(b)
    el=pg.locator
    go(pg,'simulator')
    ready(pg)
    level(pg,'Floor 04')
    el('.tour-plan-bar [aria-label="Hide markers"]').click()
    assert el('.tour-pin').count()==0
    el('.tour-plan-bar [aria-label="Show markers"]').click()
    for what in ['Zoom in','Zoom out','Rotate view','Reset view']:
        el('.tour-tools [aria-label="'+what+'"]').click()
    el('.tour-light input').fill('0')
    expect(el('.tour-light output')).to_have_text('9:00 AM')
    el('.tour-light input').fill('1')
    expect(el('.tour-light output')).to_have_text('8:00 PM')
    el('.tour-light input').fill('0.86')
    el('[data-pin="a-living"]').hover()
    expect(el('.tour-float strong')).to_be_visible()
    room(pg,'a-living')
    screen(pg,'living-prod')
    bearing=el('.tour-bearing span')
    initial=bearing.inner_text()
    box=el('dialog[open] canvas').bounding_box()
    x,y=box['x']+box['width']/2, box['y']+box['height']/2
    pg.mouse.move(x,y)
    pg.mouse.down()
    pg.mouse.move(x+145,y+10,steps=4)
    pg.mouse.up()
    expect(bearing).not_to_have_text(initial)
    el('dialog [aria-label="Reset view"]').click()
    expect(bearing).to_have_text(initial)
    el('[aria-label="Next room"]').click()
    expect(el('#tour-room-title')).to_have_text('Dining')
    el('[aria-label="Previous room"]').click()
    expect(el('#tour-room-title')).to_have_text('Living')
    el('dialog button').filter(has_text="2D planner").click()
    expect(el('#planner-room-select')).to_have_value('a-living')
    el('#space-planner button').first.click()
    pg.get_by_role('button',name='Undo',exact=True).click()
    print('Orbit, lighting, room look, reset and planner passed')
    go(pg,'simulator')
    el('.tour-plan-bar button').filter(has_text='Rooms').click()
    el('.tour-plan-bar .tour-dropdown button').nth(4).click()
    ready(pg,True)
    screen(pg,'bedroom-prod')
    el('dialog button').filter(has_text='Plan a viewing').click()
    expect(el('#booking-floor-select')).to_have_value('04')
    expect(el('[aria-label="Shortlisted units"]')).to_contain_text('Floor 04')
    el('#demo-full-name').fill('Viewing Test')
    el('#demo-email').fill('example@example.com')
    el('#demo-phone').fill('9876543210')
    el('#booking-demo [type=submit]').click()
    with pg.expect_download() as down:
        el('a[download="Lumina-viewing-request.txt"]').click()
    drafted=down.value.path().read_text()
    assert 'Bedroom' in drafted and 'Floor 04' in drafted and 'example@example.com' in drafted
    print('Local viewing request checked')
    pg.close()

def test_variants(b):
    pg=setup(b)
    el=pg.locator
    go(pg,'configurations')
    screen(pg,'configuration-prod')
    pg.get_by_role('group',name='Filter apartment configurations').locator('button').nth(3).click()
    pg.get_by_role('group',name='Card display mode').locator('button').last.click()
    assert el('.residence-cta').count()==4
    pg.get_by_role('group',name='Filter apartment configurations').locator('button').first.click()
    assert el('.residence-cta').count()==6
    for i in range(6):
        link=el('.residence-cta').nth(i)
        variant=link.locator('xpath=ancestor::article').get_attribute('data-testid').split('card-')[1]
        link.click()
        ready(pg)
        expect(el('.tour-plan-bar select')).to_have_value(variant)
        el('.tour-plan-bar button').filter(has_text='Rooms').click()
        el('.tour-plan-bar .tour-dropdown button').first.click()
        ready(pg,True)
        title=el('#tour-room-title')
        assert title.inner_text()
        count=el('.tour-pin').count()
        assert count in [8,9,12,13,15]
        seen=set()
        for j in range(count):
            seen.add(title.inner_text())
            expect(el('.room-step span')).to_have_text('%02d / %02d'%(j+1,count))
            el('[aria-label="Next room"]').click()
            ready(pg,True)
        expect(el('.room-step span')).to_have_text('01 / %02d'%count)
        assert len(seen)>5
        print('Checked',count,'room cameras')
        pg.keyboard.press('Escape')
        expect(el('.tour-room')).to_have_count(0)
        print('Variant and room',variant)
    el('.tour-links button').click()
    el('[aria-label="Zoom in floor plan"]').click()
    el('[aria-label="Reset floor plan zoom and pan"]').click()
    el('[data-testid="room-hotspot-c4-bed1"]').click()
    el('#floor-plan-explorer button').filter(has_text='Explore Interactive 3D Room').click()
    ready(pg,True)
    expect(el('#tour-room-title')).to_contain_text('Bedroom')
    el('.tour-dismiss').click()
    el('#compare-left-select').select_option('type-c-first-v1')
    expect(el('#compare-left-select')).to_have_value('type-c-first-v1')
    print('2D explorer, interactive room and comparison passed')
    pg.close()

def test_amenities(b):
    pg=setup(b)
    el=pg.locator
    go(pg,'simulator')
    ready(pg)
    el('.tour-tabs button').last.click()
    ready(pg)
    assert el('.tour-card-row button').count()==4
    el('.tour-card-row button').nth(1).hover()
    screen(pg,'facilities-prod')
    el('.tour-card-row button').nth(1).click()
    ready(pg,True)
    expect(el('#tour-room-title')).to_contain_text('Gym')
    pg.keyboard.press('Escape')
    go(pg,'facilities')
    screen(pg,'cards-prod')
    for i in range(4):
        card=el('.amenities article').nth(i)
        card.locator('summary').click()
        assert card.locator('ul').is_visible()
        card.locator('button').click()
        ready(pg,True)
        screen(pg,'facility-inside-'+str(i))
        print('Opened',el('#tour-room-title').inner_text())
        if i==3:
            el('dialog button').filter(has_text='Plan a viewing').click()
            expect(el('[aria-label="Shortlisted units"]')).to_contain_text('Terrace Level')
        else:
            el('.tour-dismiss').click()
    pg.close()


def test_mobile(b):
    pg=setup(b,True)
    el=pg.locator
    screen(pg,'phone-home')
    el('[aria-label="Open navigation"]').tap()
    el('.nav-more a').first.tap()
    ready(pg)
    screen(pg,'phone-tower')
    el('.tour-tabs button').nth(1).tap()
    ready(pg)
    screen(pg,'phone-plan')
    el('[data-pin="a-bed1"]').tap()
    ready(pg,True)
    screen(pg,'phone-bedroom')
    el('dialog [aria-label="Zoom in"]').tap()
    el('dialog [aria-label="Rotate view"]').tap()
    el('.tour-dismiss').tap()
    level(pg,'Floor 01')
    room(pg,'gym')
    pg.keyboard.press('Escape')
    for width,height in [(320,690),(390,844),(768,1024),(1024,768),(1536,960)]:
        pg.set_viewport_size({'width':width,'height':height})
        pg.wait_for_timeout(250)
        assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for selector in ('.tour-top','.tour-plan-bar','.tour-base','.pnr-nav'):
            r=el(selector).bounding_box()
            assert r['x']>=-1 and r['x']+r['width']<=width+1,(width,selector,r)
    print('Phone navigation, touch and viewport checks passed')
    pg.close()

def test_recovery(b):
    pg=setup(b)
    pg.route('**/tour.glb',lambda r:r.abort())
    pg.locator('.hero-ctas .pearl').click()
    ready(pg)
    pg.locator('.tour-tabs button').nth(1).click()
    expect(pg.locator('.tour-status')).to_contain_text('tour.glb',timeout=45000)
    pg.unroute('**/tour.glb')
    pg.locator('.tour-status button').click()
    ready(pg)
    print('Missing GLB and retry passed')
    pg.close()

def test_no_gpu(p):
    b=browser(p,False)
    pg=setup(b)
    go(pg,'simulator')
    expect(pg.locator('.tour-status')).to_contain_text('WebGL 2',timeout=45000)
    assert pg.locator('.tour-status a').get_attribute('href').endswith('.pdf')
    print('WebGL disabled fallback passed')
    b.close()

if __name__=='__main__':
    suites=os.getenv('TOUR_SUITES','desktop rooms variants amenities mobile recovery disabled').split()
    with sync_playwright() as p:
        b=browser(p)
        for name,test in [('desktop',test_desktop),('rooms',test_rooms),('variants',test_variants),('amenities',test_amenities),('mobile',test_mobile),('recovery',test_recovery)]:
            if name in suites:
                test(b)
        b.close()
        if 'disabled' in suites:
            test_no_gpu(p)
    assert not errors, errors
    print('PASS',suites)
