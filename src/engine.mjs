// Two buyers, one ticket. A way of selling is a list of steps; each step happens all at once, and between two steps the
// other buyer may go first. The same steps run here on a small copy of the database and, in the tests, as the SQL shown.
const look=(again,sql='SELECT tickets_left FROM shows WHERE id = 1')=>({name:again?'Look again':'Is one left?',sql,
  run:w=>w.left>0?null:'sold out',say:(w,no)=>no?'Oh. Sold out.':again?'Still one left.':'One left!'})
const pay={name:'Pay',run:(w,me)=>{w.paid.push(me)},say:()=>'Paid.'}
const less={name:'Take one off',sql:'UPDATE shows SET tickets_left = tickets_left - 1 WHERE id = 1',run:w=>{w.left--},say:w=>w.left<0?`Now ${w.left} left?`:`Now ${w.left} left.`}
const ticket={name:'Get the ticket',sql:'INSERT INTO tickets (buyer) VALUES ($1)',run:(w,me)=>{w.tickets.push(me)},say:()=>'It’s mine!'}

export const ways=[
 {id:'usual',name:'The usual way',steps:[look(),pay,less,ticket],
  about:'Look, pay, count down, hand over. Each line is right on its own.',cost:'It fails whenever both people look before either one has counted down.'},
 {id:'again',name:'Look again',steps:[look(),pay,look(true),less,ticket],
  about:'The first fix many people try: check once more, just before counting down.',cost:'It makes the gap smaller and leaves it open. Now some people also pay and get nothing.'},
 {id:'seat',name:'One ticket per seat',steps:[look(false,"SELECT 1 - count(*) AS tickets_left FROM seats WHERE seat = '12A'"),pay,{name:'Get the ticket',sql:"INSERT INTO seats (seat, buyer) VALUES ('12A', $1)",
   run:(w,me)=>w.tickets.length?'seat taken':(w.tickets.push(me),w.left--,null),say:(w,no)=>no?'Taken? But I paid!':'It’s mine!'}],
  about:'The database refuses a second ticket for the same seat, whatever the code does.',cost:'Nobody shares a seat any more. But the refusal comes after the payment, so you owe somebody a refund.'},
 {id:'lock',name:'Lock the row',steps:[{name:'Lock and look',sql:'BEGIN; SELECT tickets_left FROM shows WHERE id = 1 FOR UPDATE',ifNot:'ROLLBACK',waits:w=>w.lock!==null,
   run:(w,me)=>w.left>0?(w.lock=me,null):'sold out',say:(w,no)=>no?'Oh. Sold out.':'One left. Nobody touch it!'},pay,less,
   {name:'Get the ticket',sql:'INSERT INTO tickets (buyer) VALUES ($1); COMMIT',run:(w,me)=>{w.tickets.push(me);w.lock=null},say:()=>'It’s mine!'}],
  about:'The first person holds the row until they’re done. The other one waits.',cost:'It works. But everybody waits while the bank answers, so a slow bank means a long queue.'},
 {id:'one',name:'One step',steps:[{name:'Take it if it’s there',sql:'UPDATE shows SET tickets_left = tickets_left - 1 WHERE id = 1 AND tickets_left > 0',
   run:w=>w.left>0?(w.left--,null):'sold out',say:(w,no)=>no?'Oh. Sold out.':'I’ve got the last one!'},pay,ticket],
  about:'Looking and counting down become one step, so nobody fits in between.',cost:'It works, and any wait is over before the bank is asked. If the payment fails, you have to put the ticket back.'}]

export const start=()=>({left:1,paid:[],tickets:[],lock:null})
export const fresh=()=>({world:start(),at:[0,0],end:[null,null],log:[]})
export const people=['Ana','Ben']
/** Who can go now: not finished, and not waiting for a lock. */
export const open=(way,s)=>[0,1].filter(i=>!s.end[i]&&!way.steps[s.at[i]].waits?.(s.world))
/** The state after this person's next step. The state given stays as it was. */
export function step(way,s,i){
  const n={world:{...s.world,paid:[...s.world.paid],tickets:[...s.world.tickets]},at:[...s.at],end:[...s.end],log:[...s.log]},it=way.steps[s.at[i]]
  const no=it.run(n.world,people[i])||null
  n.at[i]++;if(no)n.end[i]=no;else if(n.at[i]===way.steps.length)n.end[i]='done'
  n.log.push({who:i,name:it.name,say:it.say(n.world,no),no,left:n.world.left});return n
}
/** What went wrong, if anything: two tickets, or money taken for nothing. */
export const verdict=s=>s.world.tickets.length>1?'twice':s.world.paid.length>s.world.tickets.length?'nothing':'fine'
/** Every order in which the steps can happen. */
export function explore(way){
  const all=[],go=s=>{const can=open(way,s);if(!can.length){all.push({order:s.log.map(l=>l.who),log:s.log,world:s.world,end:s.end,verdict:verdict(s)});return}for(const i of can)go(step(way,s,i))}
  go(fresh());return all
}
export const count=all=>({all:all.length,twice:all.filter(o=>o.verdict==='twice').length,nothing:all.filter(o=>o.verdict==='nothing').length,fine:all.filter(o=>o.verdict==='fine').length})
