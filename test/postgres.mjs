// Replays every order on a real PostgreSQL, one connection for each buyer, and compares each step with the page.
// It makes a schema with a new name for each run, and drops only that one. DATABASE_URL says where; see CONTRIBUTING.md.
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync} from 'node:fs'
import pg from 'pg'
import {ways,people,fresh,open,step,explore,count} from '../src/engine.mjs'
const expected=JSON.parse(readFileSync(new URL('expected.json',import.meta.url))), schema=`sold_twice_${randomBytes(6).toString('hex')}`
// Without DATABASE_URL: the throwaway database from CONTRIBUTING.md, on this computer only.
const local='postgres', where=process.env.DATABASE_URL?{connectionString:process.env.DATABASE_URL}:{host:'127.0.0.1',port:5439,user:local,password:local,database:local}
const everyone=Array.from({length:3},()=>new pg.Client(where))
const [watcher,...buyers]=everyone, pid=[]

/** Runs one step as this buyer. True when the database turned the buyer away. */
async function run(it,i){
  let no=false
  for(const sql of it.sql.split('; ')){
    try{
      const r=await buyers[i].query(sql,sql.includes('$1')?[people[i]]:[])
      if(r.command==='SELECT')no=Number(r.rows[0].tickets_left)<1
      if(r.command==='UPDATE')no=r.rowCount===0
    }catch(e){if(e.code!=='23505')throw e;no=true} // 23505: that seat is taken
  }
  if(no&&it.ifNot)await buyers[i].query(it.ifNot)
  return no
}
async function waiting(i){
  for(const end=Date.now()+5000;Date.now()<end;){
    const {rows}=await watcher.query('SELECT pg_blocking_pids($1) AS by',[pid[i]])
    if(rows[0].by.includes(pid[1-i]))return
  }
  assert.fail(`${people[i]} should be waiting for ${people[1-i]}`)
}
async function replay(way,order,name){
  await watcher.query('TRUNCATE tickets, seats; UPDATE shows SET tickets_left = 1')
  const left=way.id==='seat'?way.steps[0].sql:'SELECT tickets_left FROM shows WHERE id = 1', asked=[], paid=[]
  let s=fresh()
  for(const i of order.order){
    const it=way.steps[s.at[i]];s=step(way,s,i);const l=s.log.at(-1), here=`${name}, step ${s.log.length} (${people[i]}: ${it.name})`
    if(it.sql)assert.equal(await(asked[i]??run(it,i)),!!l.no,`${here}: turned away or not`);else paid.push(people[i])
    asked[i]=null
    assert.deepEqual(s.world.paid,paid,`${here}: who has paid`)
    assert.equal(Number((await buyers[i].query(left)).rows[0].tickets_left),l.left,`${here}: tickets left`)
    // Where the page makes somebody wait, the database must do so too: ask now, and see it blocked.
    for(const w of [0,1])if(!s.end[w]&&!open(way,s).includes(w)&&!asked[w]){asked[w]=run(way.steps[s.at[w]],w);await waiting(w)}
  }
  const has=(await watcher.query('SELECT buyer FROM tickets UNION ALL SELECT buyer FROM seats')).rows.map(r=>r.buyer)
  assert.deepEqual(has.sort(),[...s.world.tickets].sort(),`${name}: who has a ticket`)
  const {rows}=await watcher.query("SELECT pid FROM pg_stat_activity WHERE pid = ANY($1) AND state LIKE 'idle in transaction%'",[pid])
  assert.equal(rows.length,0,`${name}: somebody left a transaction open`)
  const verdict=has.length>1?'twice':paid.some(p=>!has.includes(p))?'nothing':'fine'
  assert.equal(order.verdict,verdict,`${name}: how it ends`);return {verdict}
}
async function main(){
  for(const c of everyone)await c.query(`SET search_path = ${schema}; SET lock_timeout = '10s'`)
  for(const c of buyers)pid.push((await c.query('SELECT pg_backend_pid() AS pid')).rows[0].pid)
  await watcher.query('CREATE TABLE shows (id int PRIMARY KEY, tickets_left int NOT NULL); INSERT INTO shows VALUES (1, 1); CREATE TABLE tickets (buyer text NOT NULL); CREATE TABLE seats (seat text PRIMARY KEY, buyer text NOT NULL)')
  const version=(await watcher.query('SHOW server_version')).rows[0].server_version, wrong=[]
  let total=0
  for(const way of ways){
    const ends=[]
    for(const [n,order] of explore(way).entries()){
      try{ends.push(await replay(way,order,`${way.name}, order ${n+1}`))}
      catch(e){if(e.code!=='ERR_ASSERTION')throw e;wrong.push(e.message);for(const c of buyers)await c.query('ROLLBACK')}
    }
    total+=ends.length
    if(!wrong.length)assert.deepEqual(count(ends),expected[way.id],`${way.name}: the database's own counts`)
  }
  if(wrong.length)throw new Error(`${wrong.length} orders differ from PostgreSQL ${version}. The first ones:\n${wrong.slice(0,5).join('\n')}`)
  console.log(`${total} orders replayed on PostgreSQL ${version}, two connections, every step as on the page`)
}
let made=false;const faults=[], attempt=async work=>{try{await work()}catch(e){faults.push(e)}}
await attempt(async()=>{
  for(const c of everyone)await c.connect()
  await watcher.query(`CREATE SCHEMA ${schema}`);made=true
  await main()
})
// Buyers first: a transaction left open would hold up the drop. Whatever fails here fails the run as well.
for(const c of buyers)await attempt(()=>c.end())
if(made)await attempt(()=>watcher.query(`DROP SCHEMA ${schema} CASCADE`))
await attempt(()=>watcher.end())
for(const e of faults)console.log(e.stack)
process.exitCode=faults.length?1:0
