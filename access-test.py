from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('BROWSER_PATH'),args=['--no-sandbox'])
 errors=[]
 def page():
  t=b.new_page(viewport={'width':1240,'height':860})
  t.set_default_timeout(4600)
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto('http://localhost:8788/',wait_until='networkidle')
  t.click('#roles')
  t.wait_for_selector('.gate.student')
  return t
 t=page()
 assert t.locator('.gate-grid a').count()==5
 t.evaluate('window.scrollTo(0,0)'); t.wait_for_timeout(300)
 t.screenshot(path='../Dishari-Login-v8.png',full_page=True)
 t.set_viewport_size({'width':360,'height':810})
 assert t.evaluate('document.body.scrollWidth')==360
 t.click('.gate.student')
 t.click('a[href="#student/register"]')
 t.fill('[name=name]','Demo')
 t.click('#portal button.primary')
 k=t.inner_text('#portal code')
 t.click('[data-op=saved]')
 t.click('[data-tab="3"]')
 t.click('#familyLink summary')
 t.click('[data-op=familyCreate]')
 key=t.inner_text('#familyLink code')
 assert k!=key and len(key)==32
 u=page()
 u.click('.gate.parent')
 u.fill('[name=key]',key)
 u.click('[data-op=reveal]')
 assert u.locator('#signkey').get_attribute('type')=='text'
 u.check('[name=remember]')
 u.click('#portal .primary')
 u.wait_for_selector('.familyReport')
 assert not u.locator('[data-tab]').count()
 def api(op):
  return u.evaluate("""async op=>{let r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});return [r.status,await r.json()]}""",op)
 assert set(api('me')[1])=={'user','summary','lessons','expires'}
 assert api('familyCreate')[0]==401
 assert api('submit')[0]==401
 u.reload();u.wait_for_selector('.familyReport')
 u.select_option('#language','en')
 u.wait_for_selector('text=Family report')
 assert key not in u.evaluate('JSON.stringify(localStorage)')
 t.click('[data-op=familyStop]')
 t.wait_for_selector('[data-op=familyCreate]')
 u.click('[data-op=refresh]')
 u.wait_for_selector('.gateway')
 assert api('me')[0]==401
 u.click('.gateway nav a:last-child')
 assert u.input_value('#chooseRole')=='parent'
 u.fill('[name=key]',key);u.click('#portal button.primary')
 u.wait_for_selector('#warning:not(:empty)')
 t.click('[data-op=logout]');t.wait_for_selector('.gate.student');t.click('.gate.teacher')
 t.select_option('#chooseRole','student')
 t.wait_for_url('**/#student/login')
 t.fill('#signkey',k);t.click('#portal button.primary')
 t.wait_for_selector('[data-tab]')
 t.goto('http://localhost:8788/#login');t.wait_for_selector('.signin a[href="#desk"]')
 assert not errors,errors
 print('PASS 5 portals, registration, family access, limited report, revocation, language, saved role, logout, session resume, 360px width')
