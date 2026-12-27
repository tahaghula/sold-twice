// Plays the page in Chrome. One named check per behaviour, each on its own page; all of them run.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {ways,people,explore,count} from '../src/engine.mjs'
import {serve} from './serve.mjs'
const axe=readFileSync(new URL('../node_modules/axe-core/axe.min.js',import.meta.url),'utf8')
const site=await serve(), browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
const phone={viewport:{width:360,height:780},hasTouch:true,isMobile:true}, checks=[], check=(name,use,options)=>checks.push({name,use,options})
const go=async(p,order)=>{for(const i of order)await p.click(`[data-who="${i}"]`)}
const first=(way,verdict)=>explore(way).find(o=>o.verdict===verdict)
const choose=(p,way)=>p.click(`[data-way="${way.id}"]`)
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
async function clean(p,where){
  if(!await p.evaluate(()=>!!window.axe))await p.evaluate(axe)
  await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished)))
  const {violations}=await p.evaluate(()=>window.axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}))
  assert.deepEqual(violations.map(v=>`${v.id}: ${v.nodes[0].target}`),[],where)
}
check('the ticket can be sold twice, and the page says so',async p=>{
  assert.equal(await p.isVisible('#every'),false,'every order is a surprise until the first ending')
  await go(p,first(ways[0],'twice').order)
  assert.equal(await p.innerText('.end h2'),'Sold twice!');assert.equal(await p.innerText('#left'),'−1')
  assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Sold twice!','the ending has the focus')
  assert.equal(await p.isVisible('#every'),true)
})
check('one after the other works, and the second person goes home',async p=>{
  await go(p,[0,0,0,0]);assert.match(await p.innerText('[data-who="0"]'),/has a ticket/);assert.equal(await p.isDisabled('[data-who="0"]'),true)
  await go(p,[1]);assert.equal(await p.innerText('.end h2'),'That one works.')
})
check('each way shows its counts, its SQL and an ending of every kind it has',async p=>{
  await go(p,first(ways[0],'fine').order)
  for(const way of ways){
    await choose(p,way);const all=explore(way),c=count(all),bad=c.all-c.fine
    assert.equal(await p.locator('.strip').count(),c.all,way.name)
    assert.equal(await p.innerText('#every-title'),bad?`${bad} of ${c.all} stories end badly`:`All ${c.all} stories end well`)
    assert.deepEqual(await p.locator('#code code').allInnerTexts(),way.steps.flatMap(s=>[s.sql??'the bank takes the money',...s.ifNot?[`If none is left: ${s.ifNot}`]:[]]))
    const row=p.locator('#rows tr').nth(ways.indexOf(way)).locator('td')
    assert.deepEqual((await row.allInnerTexts()).slice(0,3).map(Number),[c.all,c.twice,c.nothing])
    for(const [verdict,title] of [['twice','Sold twice!'],['nothing','Paid for nothing!'],['fine','That one works.']]){
      const o=first(way,verdict);if(!o)continue
      await go(p,o.order);assert.equal(await p.innerText('.end h2'),title,way.name);await p.click('#again')
    }
  }
})
check('with the row locked, the other person has to wait',async p=>{
  await go(p,first(ways[0],'fine').order);await choose(p,ways.find(w=>w.id==='lock'))
  await go(p,[0]);assert.equal(await p.isDisabled('[data-who="1"]'),true);assert.match(await p.innerText('[data-who="1"]'),/has to wait/)
  await go(p,[0,0,0]);assert.equal(await p.isDisabled('[data-who="1"]'),false)
})
for(const size of [{width:683,height:384},{width:320,height:640}])check(`the button you press stays in view at ${size.width} pixels`,async p=>{
  await go(p,first(ways[0],'twice').order);await p.click('#again');await go(p,[0,0,0,0])
  await p.focus('[data-way="lock"]');await p.keyboard.press('Enter')
  const r=await p.evaluate(()=>{const e=document.activeElement,b=e.getBoundingClientRect();return {way:e.dataset.way,top:b.top,under:innerHeight-b.bottom}})
  assert.equal(r.way,'lock');assert.ok(r.top>=0&&r.under>=0,JSON.stringify(r))
},{viewport:size})
check('a strip opens its own story',async p=>{
  await go(p,first(ways[0],'fine').order);await choose(p,ways[1]);const all=explore(ways[1])
  for(const n of [0,57,187]){
    await p.click(`[data-i="${n}"]`)
    assert.deepEqual(await p.locator('#read-page em').allInnerTexts(),all[n].order.map(i=>people[i]))
    assert.deepEqual(await p.locator('#read-page .say').allInnerTexts(),all[n].log.map(l=>l.say))
    assert.equal(await p.getAttribute(`[data-i="${n}"]`,'aria-pressed'),'true')
  }
})
check('it can be played with the keyboard alone',async p=>{
  await p.keyboard.press('Tab');await p.keyboard.press('Tab')
  for(let n=0;n<4;n++)await p.keyboard.press('Enter') // the focus stays with Ana
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.who),'1','when Ana is done, Ben has the focus')
  await p.keyboard.press('Enter');assert.equal(await p.innerText('.end h2'),'That one works.')
  await p.keyboard.press('Tab');await p.keyboard.press('Enter');assert.equal(await p.locator('.panel').count(),0,'try another order')
})
check('the skip link shows every order at once',async p=>{
  await p.keyboard.press('Tab');await p.keyboard.press('Enter');assert.equal(await p.isVisible('#orders'),true)
})
for(const [name,options] of [['laptop',{viewport:{width:1366,height:768}}],['phone',phone]])check(`accessible and never too wide on a ${name}`,async p=>{
  await clean(p,'start');await go(p,[0,1,0]);await clean(p,'in the middle');assert.ok(await wide(p)<=0)
  await p.click('#again');await go(p,first(ways[0],'twice').order)
  for(const way of ways){
    await choose(p,way);await p.click('[data-i="0"]');await clean(p,way.name);assert.ok(await wide(p)<=0,`${way.name}: too wide`)
    const small=await p.locator('button:visible').evaluateAll(all=>all.map(b=>b.getBoundingClientRect()).filter(r=>r.width<24||r.height<24).length)
    assert.equal(small,0,`${way.name}: a button under 24 pixels`)
  }
},options)
check('at 320 pixels nothing is cut off',async p=>{await go(p,first(ways[0],'twice').order);assert.ok(await wide(p)<=0)},{viewport:{width:320,height:640}})
check('nothing moves for people who ask for that',async p=>{
  await go(p,[0]);assert.equal(await p.evaluate(()=>document.getAnimations().length),0)
},{reducedMotion:'reduce'})

const only=process.argv[2], failed=[]
async function one({name,use,options={}}){
  const context=await browser.newContext({viewport:{width:1366,height:768},...options}),p=await context.newPage(),bad=[]
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>m.type()==='error'&&bad.push(m.text()))
  p.on('request',r=>r.url().startsWith(site.url)||r.url().startsWith('data:')||bad.push(`asked ${r.url()}`))
  try{await p.goto(site.url);await use(p);assert.deepEqual(bad,[]);assert.deepEqual(await context.cookies(),[]);console.log(`ok   ${name}`)}
  catch(e){failed.push(name);console.log(`FAIL ${name}\n     ${e.message.split('\n').slice(0,12).join('\n     ')}`)}
  finally{await context.close()}
}
const list=checks.filter(c=>!only||c.name.includes(only)), queue=[...list]
await Promise.all(Array.from({length:3},async()=>{while(queue.length)await one(queue.shift())}))
await browser.close();site.close()
console.log(`${list.length-failed.length} of ${list.length} checks passed`);process.exitCode=failed.length||!list.length?1:0
