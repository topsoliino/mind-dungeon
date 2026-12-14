"""Run with Playwright for Python and its Chromium installation."""
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block")
        page.set_default_timeout(3500)
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.route("**/src/cloud.mjs",lambda route:route.fulfill(content_type="text/javascript",body="""
          import {buildWorlds} from './learning/adventure.mjs';
          import {cardsFor} from './learning/schedule.mjs';
          export class Cloud {
            async restore(){this.user={id:'atlas-test'}}
            async bootstrap(){
              const pack=await (await fetch('../questions/kvt3.json')).json();
              const packs=[pack,...Array.from({length:6},(_,i)=>({...pack,packId:'test-'+(i+2)}))];
              const worlds=buildWorlds(packs,cardsFor(packs)),completed={};
              const index=Number(localStorage.getItem('index')||0);
              for(const w of worlds.slice(0,index))for(const s of w.stages)completed[s.id]={correct:6};
              for(const s of worlds[index].stages.slice(0,Number(localStorage.getItem('done')||0)))completed[s.id]={correct:6};
              return [{name:'Test',active_pack_ids:[pack.packId],progress:{tutorialVersion:99,adventure:{completed}}},packs.slice(1).map(data=>({pack_id:data.packId,data}))];
            }
            async updateSave(old,patch){return {...old,...patch}}
          }
        """))
        page.goto(f"http://127.0.0.1:{server.server_port}/beta/")
        def open_path(index,done=0):
            page.evaluate("([i,d])=>{localStorage.index=i;localStorage.done=d}",[index,done])
            page.reload()
            page.get_by_text('Abenteuermodus',exact=True).first.tap()
            page.locator('.atlas-start').wait_for()
            page.wait_for_timeout(160)
            assert page.locator('.atlas-choose small').inner_text().startswith('WELT '+str(index+1))
        def check():
            problems=page.evaluate("""()=>{
              const problems=[],rect=s=>document.querySelector(s).getBoundingClientRect();
              if(document.body.scrollWidth>innerWidth)problems.push('overflow');
              for(const sel of ['.atlas-start','.map-node.next','.map-pawlow']){
                const r=rect(sel);
                if(r.top<rect('.atlas-bar').bottom||r.bottom>rect('nav').top)problems.push(sel+' clipped');
              }
              for(const b of document.querySelectorAll('.atlas button:enabled')){
                const r=b.getBoundingClientRect();
                if(r.width&&(r.width<44||r.height<44))problems.push(b.className+' too small');
              }
              for(const img of document.querySelectorAll('.atlas img'))if(img.complete&&!img.naturalWidth)problems.push(img.src);
              return problems
            }""")
            assert not problems, problems
        for w,h in [(320,568),(375,667),(390,844),(430,932)]:
            page.set_viewport_size(dict(width=w,height=h))
            for i in range(7):
                open_path(i)
                check()
                if os.getenv("ATLAS_SHOTS"):
                    page.screenshot(path=f'/tmp/world{i}-{w}.png')
                    page.evaluate("document.documentElement.dataset.theme='dark'")
                    check()
                    page.wait_for_timeout(180)
                    page.screenshot(path=f'/tmp/night{i}-{w}.png')
                    page.evaluate("document.documentElement.dataset.theme='light'")
            # Scroll in both directions. Clouds may drift sideways but must stay
            # vertically anchored to the path, including after scrolling stops.
            page.mouse.move(w//2,h//2)
            def sky_state():
                return page.evaluate("""()=>{
                  const path=document.querySelector('.serpentine');
                  const y=path.getBoundingClientRect().top;
                  const clouds=[...path.querySelectorAll('.cloud-drift')];
                  return [scrollY,...clouds.map(c=>c.getBoundingClientRect().top-y),
                     getComputedStyle(path.querySelector('.depth-far')).backgroundPositionY]
                }""")
            start=sky_state()
            for dy in [510,780,-840,420,-320]:
                page.mouse.wheel(0,dy)
                page.wait_for_timeout(70)
                assert sky_state()[1:]==start[1:]
            page.wait_for_timeout(220)
            end=sky_state()
            assert end[0]>start[0] and len(end)>2 and end[1:]==start[1:]
            assert page.locator('.cloud-drift.in-view').count()>0
            print("Passed",w,flush=True)
        page.emulate_media(reduced_motion="reduce")
        page.set_viewport_size(dict(width=320,height=568))
        for d in [1,6,9,14]:
            open_path(0,d)
            check()
            page.evaluate("document.documentElement.dataset.theme='dark';document.documentElement.style.setProperty('--font-adjust','2px')")
            check()
            if os.getenv("ATLAS_SHOTS"): page.screenshot(path=f'/tmp/dark{d}.png')
            assert page.locator('.current-step strong').evaluate('(n)=>n.scrollHeight<=n.clientHeight+1')
            assert not page.evaluate('document.querySelector(".atlas").getAnimations({subtree:true}).length')
        page.locator('.atlas-choose').tap()
        page.locator('.world-chip').nth(1).tap()
        assert page.locator('.map-node:enabled').count()==0
        assert not errors,errors
finally:
    server.shutdown()
