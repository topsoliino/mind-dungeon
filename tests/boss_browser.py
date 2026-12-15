"""Run with Playwright for Python and its Chromium installation."""
import os,json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
out=Path(os.getenv("BOSS_SHOTS","/tmp/boss"))
out.mkdir(exist_ok=True)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        page = browser.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True,service_workers="block",record_video_dir=str(out) if os.getenv('RECORD') else None)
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
              return [JSON.parse(localStorage.saved||'null')??{name:'Test',active_pack_ids:[pack.packId],progress:{tutorialVersion:99,adventure:{completed}}},packs.slice(1).map(data=>({pack_id:data.packId,data}))];
            }
            async updateSave(old,patch){if(localStorage.fail){delete localStorage.fail;throw Error('Offline')}const next={...old,...patch};localStorage.saved=JSON.stringify(next);return next}
          }
        """))
        page.add_init_script('let seed=123456; Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)')
        page.goto(f"http://127.0.0.1:{server.server_port}/beta/")
        def open_path(index,done=0):
            page.evaluate("([i,d])=>{localStorage.index=i;localStorage.done=d}",[index,done])
            page.reload()
            page.get_by_text('Abenteuermodus',exact=True).first.tap()
            page.locator('.atlas-start').wait_for()
            page.wait_for_timeout(160)
            assert page.locator('.atlas-choose small').inner_text().startswith('WELT '+str(index+1))
        qs={q['prompt']:q for q in json.loads((root/'questions/kvt3.json').read_text())['questions']}
        seen=set()
        def snap(label):
            page.wait_for_timeout(335)
            page.screenshot(path=out/f'{i}-{label}.png')
        def check():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(i,page.viewport_size)
            bad=page.evaluate("""()=>[...document.querySelectorAll('.tactics button,.quiz-toolbar button,.quiz-choice,.rating,.curtain button')].filter(e=>e.getClientRects().length&&(e.offsetWidth<44||e.offsetHeight<44)).map(e=>e.outerHTML)""")
            assert not bad,bad
        def answer(ok):
            q=qs[page.locator('.quiz-question').inner_text()]
            seen.add(q['type'])
            if q.get('image'):
                seen.add('image')
                page.locator('.quiz-image').tap()
                page.keyboard.press('Escape')
            if q['type']=='single-choice':
                idx=q['correctIndex']
                page.get_by_text(q['choices'][idx if ok else (idx+1)%len(q['choices'])],exact=True).first.tap()
            elif q['type']=='multiple-choice':
                for idx in q['correctIndices'] if ok else q['correctIndices'][:1]:
                    page.get_by_text(q['choices'][idx],exact=True).first.tap()
                page.locator('.quiz-footer .primary').tap()
            else:
                page.locator('textarea').fill(q.get('answers',['Test'])[0] if ok else 'xxx')
                page.locator('.quiz-form .primary').tap()
                if q['type']=='short-text':
                    if ok:
                        for item in page.locator('.rubric-panel label.choice').all():item.tap()
                    page.locator('.quiz-footer .primary').tap()
            if page.locator('.companion-spotlight').count():
                page.locator('.spotlight-continue').tap()
            page.locator('.rating.red').wait_for()
            assert page.locator('.rating.green').is_enabled()==ok,q['id']
            check()
        def matrix():
            initial=page.viewport_size
            for width,height in [(320,520),(375,667),(390,844),(430,932),(1180,900)]:
                page.set_viewport_size(dict(width=width,height=height))
                check()
            page.set_viewport_size(initial)
        for i in range(7):
            w,h=[(390,844),(320,568),(375,667),(430,932),(320,520),(375,812),(390,844)][i]
            page.set_viewport_size(dict(width=w,height=h))
            page.emulate_media(reduced_motion='reduce' if i%2 else 'no-preference')
            page.evaluate("""i=>{localStorage.clear();localStorage['memento-display-v1']=JSON.stringify({theme:i%2?'dark':'light',size:[0,2,-2,0,2,2,0][i]})}""",i)
            open_path(i,-1)
            snap('path')
            page.locator('.atlas-start').tap()
            page.locator('.curtain').wait_for()
            check()
            matrix()
            snap('open')
            if i%2:
                assert not page.locator('.arena').evaluate('(e)=>e.getAnimations({subtree:true}).length')
            else:
                assert page.locator('.arena').evaluate('(e)=>e.getAnimations({subtree:true}).length')
            page.locator('.curtain .primary').tap()
            matrix()
            snap('turn')
            page.locator('.arena-info').focus()
            page.keyboard.press('Enter')
            page.locator('dialog.arena-help').wait_for()
            matrix()
            page.keyboard.press('Escape')
            page.locator('.tactics button').nth(1).press('Space')
            assert page.locator('.tactics button').nth(1).get_attribute('aria-pressed')=='true'
            phase=False
            for turn in range(17):
                check()
                if page.locator('.break-line').count() and not phase and page.locator('.climax').count():
                    matrix()
                    phase=True
                    snap('phase')
                page.locator('.tactics button').nth(turn%2).tap()
                answer(turn!=1)
                if turn==1:
                    assert page.locator('.arena.blocked,.arena.miss').count()==1
                if turn<2:matrix()
                if turn<2:snap(['hit','miss'][turn])
                if i==0 and turn==0:
                    page.evaluate("localStorage.fail=1")
                    page.locator('.rating.yellow').tap()
                    assert page.locator('.rating.yellow').is_visible()
                    assert page.evaluate('JSON.parse(localStorage.saved).progress.adventure.active.index')==0
                page.locator('.rating.yellow').tap()
                if page.locator('.curtain').count():break
                if i==0 and turn==2:
                    prompt=page.locator('.quiz-question').inner_text()
                    page.locator('.quiz-toolbar button').first.tap()
                    page.get_by_role('button',name='Pausieren',exact=True).tap()
                    open_path(i,-1)
                    page.locator('.atlas-start').tap()
                    assert page.locator('.quiz-question').inner_text()==prompt
            assert phase and page.locator('.arena.won').count()
            matrix()
            snap('won')
            page.evaluate('delete localStorage.saved')
            open_path(i,-1)
            page.locator('.atlas-start').tap()
            page.locator('.curtain .primary').tap()
            for _ in range(6):
                answer(False)
                page.locator('.rating.red').tap()
                if page.locator('.curtain').count():break
            assert page.locator('.arena.lost').count()
            matrix()
            snap('lost')
            page.locator('.arena-review summary').tap()
            assert page.locator('.arena-review h3').count()>0
            page.locator('.curtain .primary').tap()
            assert 'Erneut' in page.locator('.atlas-start').inner_text()
            print(i,seen,flush=True)
        assert len(seen)==5
        # Both encounter types can be abandoned, including directly from the boss entrance.
        page.evaluate('localStorage.clear()')
        open_path(0,-1)
        page.locator('.atlas-start').tap()
        page.get_by_role('button',name='Bosskampf verlassen',exact=True).tap()
        page.get_by_role('button',name='Bosskampf abbrechen',exact=True).tap()
        page.locator('.atlas-start').wait_for()
        assert page.evaluate('JSON.parse(localStorage.saved).progress.adventure.active') is None
        for done,name in [(0,'Abschnitt'),(-1,'Bosskampf')]:
            page.evaluate('localStorage.clear()')
            open_path(0,done)
            page.locator('.atlas-start').tap()
            if done==-1:
                page.get_by_role('button',name='Bosskampf verlassen',exact=True).tap()
                page.get_by_role('button',name='Weiterspielen',exact=True).tap()
                page.locator('.curtain .primary').tap()
            answer(True)
            page.locator('.rating.yellow').tap()
            before=page.evaluate('JSON.parse(localStorage.saved).progress')
            assert before['adventure']['active']['index']==1
            page.get_by_role('button',name=name+' verlassen',exact=True).tap()
            page.get_by_role('button',name='Weiterspielen',exact=True).tap()
            assert page.locator('.quiz-question').is_visible()
            # Failed save must not abandon the run or discard its UI state.
            page.get_by_role('button',name=name+' verlassen',exact=True).tap()
            page.evaluate('localStorage.fail=1')
            page.get_by_role('button',name=name+' abbrechen',exact=True).tap()
            page.get_by_text('Offline',exact=True).wait_for()
            assert page.locator('.quiz-question').is_visible()
            page.get_by_role('button',name=name+' verlassen',exact=True).tap()
            page.get_by_role('button',name=name+' abbrechen',exact=True).tap()
            page.locator('.atlas-start').wait_for()
            after=page.evaluate('JSON.parse(localStorage.saved).progress')
            assert after['adventure']['active'] is None
            assert after['adventure'].get('completed')==before['adventure'].get('completed')
            assert {k:v for k,v in after.items() if k!='adventure'}=={k:v for k,v in before.items() if k!='adventure'}
            page.locator('.atlas-start').tap()
            if done==-1:page.locator('.curtain .primary').tap()
            assert page.evaluate('JSON.parse(localStorage.saved).progress.adventure.active.index')==0
        page.close()
        browser.close()
        assert not errors,errors
finally:
    server.shutdown()
