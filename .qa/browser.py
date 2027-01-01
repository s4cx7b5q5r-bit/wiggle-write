"""Run from a checkout with Playwright browsers installed. Pass wk for WebKit."""
from playwright.sync_api import sync_playwright
import threading, http.server, sys, os, re
from pathlib import Path

os.chdir(Path(__file__).resolve().parents[1])
source = Path("index.html").read_text()
names = re.findall(r"function (\w+)\(",source)
assert len(names)==len(set(names)), "Duplicate function"
assert "speechSynthesis" not in source
assert source.rstrip().endswith("<!-- wiggle-complete -->")
errors = []
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=srv.serve_forever,daemon=True).start()
pw=sync_playwright().start()
wk='wk' in sys.argv
engine=pw.webkit if wk else pw.chromium
b=engine.launch(executable_path=os.environ.get("BROWSER_PATH"))
c=b.new_context(is_mobile=True,has_touch=True,viewport=dict(width=402,height=780))
p=c.new_page();p.set_default_timeout(7000)
p.on('pageerror',lambda e:errors.append(e))
p.on('console',lambda m:print(m.text[:130]) if m.type in ('error','warning') else 0)
E=p.evaluate;wait=p.wait_for_timeout
url='http://localhost:%s/'%srv.server_port
p.goto(url);ready=lambda:p.wait_for_selector('#splash',state='detached')
ready()
tap=lambda a:p.locator('#'+a).tap()
print(E('document.body.innerText.slice(-100)'))
for w,h in [(820,1156),(1180,796),(780,402),(402,780)]:
 p.set_viewport_size(dict(width=w,height=h));wait(160)
 blocked=E('''[...document.querySelectorAll('button')].filter(b=>b.offsetWidth).filter(b=>{let r=b.getBoundingClientRect();return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}).map(b=>b.id)''');assert not blocked,(w,blocked)

 tap('t-n9');wait(140);tap('homeBtn')
tap('moreBtn');wait(500);tap('families');wait(500);p.locator('#sets button').first.tap();tap('homeBtn')
tap('mission');wait(3000);assert not p.locator('#puzzleHint').is_hidden();tap('homeBtn')
for k in ['team','duoBtn','t-sq','t-n99','t-mix']:tap('moreBtn');wait(500);tap(k);wait(200);tap('homeBtn')
move="""([start,end,x=201,step=5])=>{let ev=(type,y)=>cv.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:7,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));ev('down',start);if(step)for(let y=start+step;y<=end;y+=step)ev('move',y);ev('up',end)}"""
tap('t-n9')
for y in range(156,645,55):E(move,[y,y,201,0])
assert not E('localStorage["snail-trail-v1"]')
tap('againBtn');E(move,[145,365]);tap('homeBtn');p.reload();ready();tap('resume');E(move,[365,628]);wait(3000)
assert E('JSON.parse(localStorage["snail-trail-v1"]).best["1"]')==3
# the Pencil wins over a resting hand, and is counted on its own
E("""async()=>{document.getElementById('t-pick').click();pickSeg.children[1].click();pickGrid.querySelector('[data-s="1"]').click();await new Promise(r=>setTimeout(r,300));
let ev=(type,id,t,x,y)=>cv.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:id,pointerType:t,clientX:x,clientY:y,width:t=='pen'?1:26,height:t=='pen'?1:26,bubbles:true}));
ev('down',9,'touch',208,152);for(let y=152;y<200;y+=6)ev('move',9,'touch',212,y);ev('down',1,'pen',201,145);for(let y=145;y<=628;y+=5){ev('move',1,'pen',201,y);ev('move',9,'touch',240,y+30)}ev('up',1,'pen',201,628);ev('up',9,'touch',240,650)}""")
wait(300);pen=E('JSON.parse(localStorage["snail-trail-v1"])');assert pen['pen']['tr']['1']==[1,3] and pen['tr']['1']==[1,3] and pen['pencil'],pen
p.reload();ready()
for _ in range(5):tap('verBtn')
wait(900);print('refresh',E('hint.innerText'),E('navigator.serviceWorker.controller?.scriptURL'))
if not wk:
 c.set_offline(True);p.reload();ready();print('offline',E('verBtn.innerText'));c.set_offline(False)
failed=E("""()=>{let out={};for(let ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'){
document.getElementById(ch.toUpperCase()==ch?'upBtn':'loBtn').click();document.getElementById('t-pick').click();if(/\\d/.test(ch))pickSeg.children[1].click();let b=pickGrid.querySelector('[data-s="'+ch+'"]'),paths=[...b.querySelectorAll('path')].map(path=>{let n=path.getTotalLength(),a=[];for(let i=0;i<=Math.ceil(n/2);i++)a.push(path.getPointAtLength(i*n/Math.ceil(n/2)));return a});b.click();
let xs=paths.flat().map(q=>q.x),ys=paths.flat().map(q=>q.y),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,k=Math.min(346/(w+18),554.6/(h+18),554.6/110);
for(let ps of paths){let ev=(type,q)=>cv.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:9,pointerType:'touch',clientX:201+(q.x-x-w/2)*k,clientY:377.3+(q.y-y-h/2)*k,bubbles:true}));ev('down',ps[0]);for(let q of ps)ev('move',q);ev('up',ps.at(-1))}
let score=JSON.parse(localStorage.getItem('snail-trail-v1')).best[ch];if(score!==3)out[ch]=score||0;homeBtn.click()}return out}""")
assert not failed, failed
assert not errors, errors
print("All 62 paths passed")
b.close()
pw.stop()
srv.shutdown()
