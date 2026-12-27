// Is the list of orders complete, and are the counts the ones on the page?
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ways,fresh,open,step,explore,count} from '../src/engine.mjs'
const expected=JSON.parse(readFileSync(new URL('expected.json',import.meta.url)))
assert.deepEqual(ways.map(w=>w.id),Object.keys(expected))
for(const way of ways){
  const all=explore(way);assert.deepEqual(count(all),expected[way.id],way.name)
  // A second way to find every order: deal the turns in each possible way, and skip the turn of anybody who can't go.
  const found=new Set(),n=way.steps.length
  for(let deal=0;deal<2**(2*n);deal++){
    let s=fresh()
    for(let t=0;t<2*n;t++){const i=deal>>t&1;if(open(way,s).includes(i))s=step(way,s,i)}
    while(open(way,s).length)s=step(way,s,open(way,s)[0])
    found.add(s.log.map(l=>l.who).join(''))
  }
  assert.deepEqual(all.map(o=>o.order.join('')).sort(),[...found].sort(),`${way.name}: the two lists of orders differ`)
  assert.ok(all.every(o=>o.end.every(Boolean)),`${way.name}: somebody never finishes`)
}
const s=fresh(),before=JSON.stringify(s);step(ways[0],s,0);assert.equal(JSON.stringify(s),before,'a step changed the state it was given')
console.log(`${ways.length} ways, every order found twice, counts as expected`)
