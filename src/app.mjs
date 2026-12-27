import {ways,people,fresh,open,step,verdict,explore,count} from './engine.mjs'
import {person,prop,splash} from './art.mjs'
const $=s=>document.querySelector(s), all=new Map(ways.map(w=>[w.id,explore(w)])), number=n=>n.toLocaleString('en-US')
let way=ways[0],story=fresh(),chosen=null,seen=false

const mood=l=>l.no?'shock':l.name==='Get the ticket'||l.name.startsWith('Take it')?'happy':'smile'
const panel=l=>`<li class="panel p${l.who}${l.no?' no':''}"><span class="say">${l.say}</span>${person(l.who,mood(l))}${prop(l)}<em>${people[l.who]}</em></li>`
const left=s=>{const n=s.world.left;$('#left').textContent=String(n).replace('-','−');$('#word').textContent=n===1?'ticket left':'tickets left'}
const END={twice:['Sold twice!','Two people, one seat. You broke the shop.'],nothing:['Paid for nothing!','The money is gone and there is no ticket.'],fine:['That one works.','One ticket, one person. Another order might not.']}
const loser=s=>{const i=s.end.findIndex((e,i)=>e!=='done'&&s.world.paid.includes(people[i]));return i<0?s.end.indexOf('done'):i}

function play(focus){
  const s=story,can=open(way,s),over=!can.length,v=over?verdict(s):null
  $('#intro').textContent=way===ways[0]?'Ana and Ben both press Buy. You decide who is in the next panel.':`Now with a fix: ${way.name.toLowerCase()}. Can you still break it?`
  left(s)
  const button=i=>{const e=s.end[i],waits=!e&&!can.includes(i);return `<button type="button" class="b${i}" data-who="${i}"${can.includes(i)?'':' disabled'}><b>${people[i]}</b> <span>${e==='done'?'has a ticket':e?'went home':waits?'has to wait':way.steps[s.at[i]].name}</span></button>`}
  $('#page').innerHTML=s.log.map(panel).join('')+(over
    ?`<li class="end ${v}"><div>${splash(v,loser(s))}</div><div class="words"><h2 tabindex="-1">${END[v][0]}</h2><p>${END[v][1]}</p><button type="button" id="again">Try another order</button> <button type="button" id="show">See every order</button></div></li>`
    :`<li class="ask"><b>${s.log.length?'What happens next?':'Who goes first?'}</b>${button(0)}${button(1)}${s.log.length?'<button type="button" class="plain" id="again">Start again</button>':''}</li>`)
  $('#page').querySelectorAll('[data-who]').forEach(b=>b.onclick=()=>{story=step(way,story,+b.dataset.who);play(b.dataset.who)})
  $('#again')?.addEventListener('click',()=>{story=fresh();play('0')})
  $('#show')?.addEventListener('click',()=>{reveal();$('#every').scrollIntoView();$('#every').focus({preventScroll:true})})
  if(over){reveal();if(focus!=null)$('.end h2').focus({preventScroll:true})}
  else if(focus!=null)($(`[data-who="${focus}"]:not(:disabled)`)??$('[data-who]:not(:disabled)')).focus({preventScroll:true})
  if(focus!=null)$('#page').lastElementChild.scrollIntoView({block:'nearest'})
}
function reveal(){if(seen)return;seen=true;document.body.classList.add('seen')}

const words={twice:'two tickets sold',nothing:'somebody paid for nothing',fine:'one ticket, one person'}
const strip=(o,i)=>`<button type="button" class="strip ${o.verdict}" data-i="${i}" aria-pressed="false" aria-label="Order ${i+1}: ${o.order.map(w=>people[w]).join(', ')}. ${words[o.verdict]}">${o.order.map(w=>`<i class="s${w}"></i>`).join('')}</button>`
function every(){
  const list=all.get(way.id),c=count(list),bad=c.all-c.fine;chosen=null
  $('#every-title').textContent=bad?`${number(bad)} of ${number(c.all)} stories end badly`:`All ${number(c.all)} stories end well`
  $('#every-text').textContent='Each strip is one order the steps can happen in, from top to bottom. Blue is Ana, pink is Ben. Press one to read it.'
  $('#ways').innerHTML=ways.map(w=>`<button type="button" aria-pressed="${w===way}" data-way="${w.id}">${w.name}</button>`).join('')
  $('#ways').querySelectorAll('button').forEach(b=>b.onclick=()=>{way=ways.find(w=>w.id===b.dataset.way);story=fresh();play();every();$(`[data-way="${way.id}"]`).focus()})
  $('#orders').className='orders'+(list.length>100?' many':list.length<30?' few':'');$('#orders').innerHTML=list.map(strip).join('')
  $('#orders').onclick=e=>{const b=e.target.closest('[data-i]');if(b)read(+b.dataset.i)}
  $('#key').innerHTML=[c.twice&&`<span class="k twice"></span>${number(c.twice)} sold twice`,c.nothing&&`<span class="k nothing"></span>${number(c.nothing)} paid for nothing`,`<span class="k fine"></span>${number(c.fine)} fine`].filter(Boolean).map(t=>`<span>${t}</span>`).join('')
  $('#way-name').textContent=way.name;$('#way-about').textContent=way.about;$('#way-cost').textContent=way.cost
  $('#code').innerHTML=way.steps.map(s=>`<li><b>${s.name}</b><code>${s.sql??'the bank takes the money'}</code>${s.ifNot?`<code>If none is left: ${s.ifNot}</code>`:''}</li>`).join('')
  $('#try').textContent=bad?'Break it yourself':'Try to break it';$('#try').onclick=()=>{story=fresh();play();scrollTo({top:0});$('[data-who]').focus({preventScroll:true})}
  $('#read').hidden=true
}
function read(i){
  const o=all.get(way.id)[i];$('#orders').querySelectorAll('.strip').forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
  $('#read').hidden=false;$('#read-title').textContent=`Order ${i+1}: ${words[o.verdict]}`;$('#read-page').innerHTML=o.log.map(panel).join('');$('#read-title').focus({preventScroll:true});$('#read').scrollIntoView({block:'nearest'})
}
$('#rows').innerHTML=ways.map(w=>{const c=count(all.get(w.id)),n=x=>`<td class="${x?'bad':'good'}">${number(x)}</td>`;return `<tr><th scope="row">${w.name}</th><td>${number(c.all)}</td>${n(c.twice)}${n(c.nothing)}<td>${w.cost}</td></tr>`}).join('')
$('.skip').onclick=()=>reveal()
play();every()
