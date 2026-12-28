# python test/browser.py OUT_FOLDER    needs Playwright. Set CHROMIUM to use an installed browser.
import math,os,sys,pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'shots'); out.mkdir(parents=True,exist_ok=True); app=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None); errs=[]; net=[]
    for w,h in ((1280,900),(768,1000),(375,800)):
        p=b.new_page(viewport={'width':w,'height':h}); p.on('pageerror',lambda e:errs.append(str(e))); p.on('request',lambda r:net.append(r.url) if not r.url.startswith(('file:','blob:')) else None)
        fit=lambda t:(_ for _ in ()).throw(AssertionError((w,t))) if p.evaluate('document.documentElement.scrollWidth>innerWidth') else None
        p.goto(app); assert p.inner_text('#play')=='Skip' and p.locator('nav [aria-current=page]').inner_text()=='New York'; p.click('#play'); fit('city'); N=p.evaluate('NYC'); bits=lambda m:bin(m).count('1'); three=[q for q in N['cells'] if bits(q[2])>=3]
        assert p.inner_text('#back')==str(len(three))==str(N['back']) and f"about {N['chance']} would have been." in p.inner_text('#say'); assert [sum(q[2]>>k&1 for q in N['cells']) for k in range(10)]==[s[2] for s in N['storms']] # every storm's dots add up
        p.locator('.city canvas').focus(); p.keyboard.press('ArrowRight'); assert f"in {bits(N['cells'][-1][2])} of the ten storms, and on {N['cells'][-1][4]} days since 2020" in p.inner_text('#spot'); q=N['cells'][-1]
        p.keyboard.press('ArrowRight'); x,y=p.evaluate("q=>{const b=document.querySelector('.city canvas').getBoundingClientRect();return [b.left+(q[1]*11.9+742600)/5650*b.width,b.top+(409200-q[0]*9)/4300*b.height]}",q); p.evaluate("y=>scrollBy(0,y-300)",y); y=300 if p.evaluate("scrollY")>0 else y; y=p.evaluate("q=>{const b=document.querySelector('.city canvas').getBoundingClientRect();return b.top+(409200-q[0]*9)/4300*b.height}",q); p.mouse.click(x,y); assert f"in {bits(q[2])} of the ten" in p.inner_text('#spot') # the same spot by mouse
        canvas=p.locator('.city figure canvas')
        def centres(plan=False):
            W,H=canvas.evaluate('c=>[c.width,c.height]'); cells=N['cells']; listed=N['lists'][1][:500]; rank={i:k for k,i in enumerate(listed)}
            dates=p.evaluate("""NYC.storms.map(([s])=>new Date(s).toLocaleDateString('en-GB',{dateStyle:'long',timeZone:'UTC'}))"""); dots=[]
            for i,q in enumerate(cells):
                n=bits(q[2])
                if plan:
                    if i not in rank and not q[2]&2: continue
                    layer=3 if i in rank and q[2]&2 else 2 if i in rank else 1
                    r=(0,2.6,2.7,5.6)[layer]
                else:
                    if not n: continue
                    layer=min(n,3); r=4.2+n*.9 if n>2 else 3.4 if n==2 else 2.1
                dots.append((layer,rank.get(i,i) if plan else i,i,(q[1]*11.9+742600)/5650*W,(409200-q[0]*9)/4300*H,2*r))
            big=[d for d in dots if d[0]==3]; samples=[0,0]
            for layer,_,i,x,y,r in dots:
                if layer==3 or not any((x-a)**2+(y-b)**2<=(r+R)**2 for _,_,_,a,b,R in big): continue
                top=max(d for d in dots if (x-d[3])**2+(y-d[4])**2<=d[5]**2)[2]
                covered=top!=i
                if samples[covered]>=24: continue
                # MouseEvent rounds fractional coordinates, so pass the exact centre to the click handler.
                canvas.evaluate('(c,[x,y])=>{const b=c.getBoundingClientRect();c.onclick({clientX:b.left+x*b.width/c.width,clientY:b.top+y*b.height/c.height})}',[x,y])
                q=cells[top]; detail=p.inner_text('#out p:last-child' if plan else '#spot')
                assert f"on {q[4]} day" in detail and (f"in {bits(q[2])} of the ten" if q[2] else 'none of the ten') in detail,(i,top,detail)
                assert [d in detail for d in dates]==[bool(q[2]>>k&1) for k in range(len(dates))],(i,top,detail)
                samples[covered]+=1
                if min(samples)==24: break
            assert min(samples)>0 and sum(samples)>=20,samples
        if w==1280: centres()
        q=next(q for q in N['cells'] if q[2] and not q[2]&1 and all(t==q or abs(q[0]-t[0])>7 or abs(q[1]-t[1])>7 for t in N['cells'] if t[2]))
        canvas.evaluate('(c,q)=>{const b=c.getBoundingClientRect();c.onclick({clientX:b.left+(q[1]*11.9+742600)/5650*b.width,clientY:b.top+(409200-q[0]*9)/4300*b.height})}',q); assert 'Reported flooded' in p.inner_text('#spot')
        p.locator('#to').focus(); p.keyboard.press('Home'); assert 'Storm 1 of 10' in p.inner_text('#storm') and p.inner_text('#back')=='0' and not p.inner_text('#spot'); p.click('#play'); p.wait_for_function("document.querySelector('#play').textContent!=='Skip'",timeout=30000); assert p.inner_text('#back')==str(N['back']); p.screenshot(path=out/f'{w}_0.png',full_page=True); p.click('a.go'); p.wait_for_selector('#fall'); fit('plan'); T=sum(s[2] for s in N['storms'])
        assert canvas.evaluate('c=>{c.focus();return c.tabIndex<0 && document.activeElement!==c}')
        for z,n in enumerate(N['sizes']):
            got=0; p.select_option('#size',str(z))
            for k,st in enumerate(N['storms']):
                p.select_option('#which',str(k)); assert f"{n:,} spots on your list" in p.inner_text('#storm'); p.click('#fall'); right=sum(N['cells'][i][2]>>k&1 for i in N['lists'][k][:n]); got+=right; assert p.inner_text('#out .count').startswith(str(right)) and right==N['caught'][k][z][0] and f"of the {st[2]} spots" in p.inner_text('#out'),(z,k)
            assert got==N['total'][z][0] and f"All ten storms: {got} of {T:,}, against about {N['total'][z][1]}." in p.inner_text('#out'); assert z!=2 or got==p.evaluate('RESULTS.real.main.flood')
        p.select_option('#size','2'); p.select_option('#which','1'); p.click('#fall'); p.wait_for_timeout(1500); fit('after the rain'); p.screenshot(path=out/f'{w}_10.png',full_page=True)
        assert canvas.evaluate("c=>c.tabIndex===0 && c.getAttribute('aria-label').includes('arrow keys')")
        p.keyboard.press('Tab'); assert canvas.evaluate('c=>document.activeElement===c'); p.keyboard.press('ArrowRight'); assert 'Reported flooded' in p.inner_text('#out') and canvas.evaluate('c=>document.activeElement===c')
        if w==1280: centres(True)
        assert p.is_checked('#local') and p.is_disabled('#saveFive') and len(N['next'])==1000
        pin=p.locator('#pin')
        def check(x,y):
            lat,lon=40.92-.43*y,-74.26+.565*x
            def distance(q):
                a,b=map(math.radians,(lat,q[0]*.0009))
                return 12742000*math.asin(math.sqrt(math.sin((a-b)/2)**2+math.cos(a)*math.cos(b)*math.sin(math.radians(lon-q[1]*.00119)/2)**2))
            five=sorted(N['next'],key=distance)[:5]
            assert p.locator('#spots a').count()==5
            for i,q in enumerate(five):
                a,b=f'{q[0]*.0009:.5f}',f'{q[1]*.00119:.5f}'
                link=p.locator('#spots a').nth(i)
                assert link.get_attribute('href')==f'https://www.openstreetmap.org/?mlat={a}&mlon={b}#map=18/{a}/{b}'
                assert link.get_attribute('target')=='_blank' and link.get_attribute('rel')=='noopener'
                assert f'{round(distance(q)):,} m' in p.locator('#spots li').nth(i).inner_text()
            assert bool(p.inner_text('#far'))==(distance(five[0])>2000)
            fit('five spots')
        pin.click(position={'x':2,'y':2}); assert '2 km' in p.inner_text('#far')
        pin.evaluate('(c)=>{const b=c.getBoundingClientRect();c.onclick({clientX:b.left+b.width*.2,clientY:b.top+b.height*.8})}')
        check(.2,.8)
        pin.evaluate('(c)=>{const b=c.getBoundingClientRect();c.onclick({clientX:b.left+b.width/2,clientY:b.top+b.height/2})}')
        check(.5,.5)
        pin.press('ArrowRight'); check(.5025,.5)
        pin.press('ArrowUp'); check(.5025,.4975)
        if w==375:
            p.set_viewport_size({'width':390,'height':800}); check(.5025,.4975)
            p.set_viewport_size({'width':w,'height':h})
        with p.expect_download() as d: p.click('#saveFive')
        rows=pathlib.Path(d.value.path()).read_text().splitlines()
        assert len(rows)==6 and [int(r.split(',')[0]) for r in rows[1:]]==list(range(1,6))
        for i,r in enumerate(rows[1:]):
            lat,lon=r.split(',')[2:4]
            assert p.locator('#spots a').nth(i).get_attribute('href').endswith(f'#map=18/{lat}/{lon}')
        p.check('#whole'); fit('whole city')
        with p.expect_download() as d: p.click('#save')
        rows=pathlib.Path(d.value.path()).read_text(encoding='utf-8').splitlines(); assert len(rows)==501 and rows[0].startswith('rank,borough,latitude') and rows[1].split(',')[1] in N['boroughs'] and len({len(r.split(',')) for r in rows})==1 and [int(r.split(',')[4]) for r in rows[1:]]==sorted((int(r.split(',')[4]) for r in rows[1:]),reverse=True)
        p.click('a[href="#try"].go'); p.wait_for_selector('#rain'); fit('try'); p.screenshot(path=out/f'{w}_1.png',full_page=True); assert p.locator('#rain').is_disabled()
        p.click('#ask'); p.wait_for_function("document.querySelector('#clock').textContent.includes('Puddles')",timeout=20000); p.wait_for_timeout(300); p.screenshot(path=out/f'{w}_2.png',full_page=True)
        r=p.evaluate('RESULTS.scenes[0].ordinaryRain'); 
        if w==1280: # click on the map itself
            for i in r[2]:
                x,y=p.evaluate("i=>{const m=Towns.town(RESULTS.scenes[0].seed),q=m.drains[i],b=document.querySelector('canvas').getBoundingClientRect();return [b.left+(q.x+.5)/m.w*b.width,b.top+(q.y+.5)/m.h*b.height]}",i); p.mouse.click(x,y)
        else: [p.click(f'[data-d="{i}"]') for i in r[2]]
        spare=next(i for i in range(9) if i not in r[2]); p.click(f'[data-d="{spare}"]'); assert 'There is time for three' in p.inner_text('#full')
        p.click('#rain'); p.wait_for_timeout(5000 if w==1280 else 500); p.screenshot(path=out/f'{w}_3.png',full_page=True); p.click('#skip'); p.wait_for_selector('#end',timeout=30000)
        t=p.locator('tr.you td').all_inner_texts(); assert t==[str(r[0]),f'{int(r[1]*100+.5)} cm'],(t,r); fit('end'); p.screenshot(path=out/f'{w}_4.png',full_page=True)
        p.click('#next'); p.wait_for_selector('#rain'); p.goto(app+'#street'); fit('street'); assert 'Your list appears' in p.inner_text('#todo')
        for i,(n,q,g) in enumerate((('Corner by the school','1','2'),('<b>Bus stop</b>','4','1'),('Clean one','4','0'))): p.locator('[data-f=where]').nth(i).fill(n); p.locator('[data-f=p]').nth(i).select_option(q); p.locator('[data-f=b]').nth(i).select_option(g)
        assert p.locator('#print').count()==1 and 'Report these' in p.inner_text('#todo') and p.inner_text('#todo').count('Clean one')==1 and 'Nothing to clear here' not in p.inner_text('#todo') # one drain, printed once
        p.locator('[data-f=p]').nth(2).select_option('1'); assert p.inner_text('#todo').count('Clean one')==1 and 'Nothing to clear here' in p.inner_text('#todo'); p.locator('[data-f=p]').nth(2).select_option('4')
        p.click('#add'); p.locator('[data-f=p]').nth(3).select_option('2'); assert 'Say where drain 4 is' in p.inner_text('#todo'); p.locator('[data-f=p]').nth(3).select_option('-1'); p.locator('[data-f=where]').nth(3).fill('By the park'); p.fill('#count','2'); p.locator('#count').blur(); assert 'Ask before you leave out: By the park' in p.inner_text('#todo') and 'if you have time' not in p.inner_text('#todo'); p.click('[data-x="3"]'); p.fill('#count','3'); p.locator('#count').blur() # no answer about water: not told to wait
        c=p.locator('#count'); c.fill('2'); c.blur(); c.focus(); c.press('Control+a'); c.press('Delete'); assert p.locator('.todo li').count()==2; c.blur(); assert c.input_value()=='2' and p.locator('.todo li').count()==2 and 'from 1 to 20' in p.inner_text('#badcount') # emptied: keeps the last valid number
        c.focus(); c.press('Control+a'); c.press_sequentially('12'); c.blur(); assert c.input_value()=='12'; c.fill('3'); c.blur()
        p.locator('[data-f=where]').nth(0).fill('x'*300); fit('long name'); p.locator('[data-f=where]').nth(0).fill('Corner by the school')
        li=p.locator('.todo strong').all_inner_texts(); assert li==['<b>Bus stop</b>','Corner by the school'],li; p.fill('#count','1'); p.locator('#count').blur(); assert p.locator('.todo li').count()==1 and 'Next, if you have time: Corner by the school' in p.inner_text('#todo') and p.inner_text('#badcount')==''; p.screenshot(path=out/f'{w}_5.png',full_page=True)
        p.evaluate("localStorage.setItem('puddle-first','{\"rows\":[1]}')"); p.reload(); assert p.locator('[data-f=where]').count()==3; p.locator('[data-f=where]').first.fill('Corner by the school'); p.reload(); assert p.locator('[data-f=where]').first.input_value()=='Corner by the school'; p.evaluate('localStorage.clear()')
        p.goto(app+'#try'); p.reload(); p.click('#ask'); p.evaluate("location.hash='street'"); p.wait_for_selector('.plan'); p.evaluate("location.hash='try'"); p.wait_for_function("document.querySelector('#clock')&&document.querySelector('#clock').textContent.includes('Puddles')",timeout=20000) # the puddles survive a change of page
        p.goto(app+'#test'); fit('test'); w_=p.evaluate('RESULTS.real.main'); assert p.locator('#real td').all_inner_texts()==[str(w_[k]) for k in ('flood','clog','odor','chance')]; p.screenshot(path=out/f'{w}_6.png',full_page=True)
        # neighbourhood 3: as many homes flood either way, so the heading has to say what did change
        p.goto(app+'#try'); p.reload()
        def finish(ids):
            for i in ids: p.click(f'[data-d="{i}"]')
            p.click('#rain'); p.click('#skip'); p.wait_for_selector('#end',timeout=30000)
        for k in (1,2):
            assert f'Made-up neighbourhood {k} of 5' in p.inner_text('#side'); finish((2,3,4))
            if k==1: # first try without asking the neighbour: the rule is not given away
                assert 'puddle rule' not in p.inner_text('#side') and p.locator('#ringkey').is_hidden(); fit('first try'); p.screenshot(path=out/f'{w}_8.png',full_page=True)
                p.click('#hint'); assert p.inner_text('#ask')=='Hide the puddles' and p.locator('[data-d][aria-pressed=true]').count()==0; finish((2,3,4)); assert 'puddle rule' in p.inner_text('#side')
            p.click('#next')
        miss=p.evaluate('RESULTS.miss'); assert 'Made-up neighbourhood 3 of 5' in p.inner_text('#side'); finish(miss['picks'])
        none=p.evaluate('RESULTS.scenes[2].none'); lower=int(none[1]*100+.5)-int(miss['depth']*100+.5); head=p.inner_text('#end'); side=p.inner_text('#side')
        assert head==f"{none[0]} homes flooded, as many as with nothing cleared. The water over their doorsteps, added up, was {lower} cm less.",head
        assert 'You did better than the puddle rule.' in side and 'only a quarter blocked' in side and side.count('deepest usual puddle within 10 m')==1,side; fit('third'); p.screenshot(path=out/f'{w}_7.png',full_page=True)
        # puddles asked for while the light rain was still being worked out, then a second try: they must appear
        p.click('#next'); p.click('#ask'); p.evaluate("()=>{[0,1,2].forEach(i=>document.querySelector(`[data-d='${i}']`).click());document.querySelector('#rain').click();document.querySelector('#skip').click()}"); p.wait_for_selector('#again',timeout=30000); p.evaluate("()=>document.querySelector('#again').click()"); p.wait_for_function("document.querySelector('#clock').textContent.includes('Puddles')",timeout=20000); finish((17,20,5)); assert 'The puddle rule would have helped more.' in p.inner_text('#side') # 3 homes against 1, although the water is almost as low
        p.click('#next'); finish((0,1,2)); assert p.inner_text('#next')=='See all five'; p.click('#next'); assert 'Five storms' in p.inner_text('h1') and p.locator('#all tbody tr').count()==5; fit('all five'); p.screenshot(path=out/f'{w}_9.png',full_page=True); p.click('nav a[href="#try"]'); assert 'Made-up neighbourhood 1 of 5' in p.inner_text('#side') # the address is already #try
        p.goto(app+'#nothing'); p.reload(); assert p.locator('nav [aria-current=page]').inner_text()=='New York'; p.close()
    assert not errs,errs; assert not net,net; b.close()
print('three sizes passed: New York map, every list against every storm, CSV, choose, rain, result matches the study, list, evidence, third neighbourhood. No page errors, no network requests')
