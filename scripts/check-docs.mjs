// Fails when a page and the project disagree: dead links to files, or a results table that differs from the tested counts.
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {ways} from '../src/engine.mjs'
const read=file=>readFileSync(file,'utf8'), problems=[]
const pages=[...readdirSync('.'),...readdirSync('docs').map(f=>'docs/'+f)].filter(f=>f.endsWith('.md'))
for(const page of pages)for(const [,link] of read(page).matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g))
  if(!existsSync(join(dirname(page),link)))problems.push(`${page}: no such file: ${link}`)
const expected=JSON.parse(read('test/expected.json'))
for(const page of ['README.md','docs/how-it-was-measured.md'])for(const way of ways){
  const c=expected[way.id],row=`| ${way.name} | ${c.all} | ${c.twice} | ${c.nothing} |`
  if(!read(page).includes(row))problems.push(`${page}: the table should have "${row}"`)
}
console.log(problems.length?problems.join('\n'):`${pages.length} pages agree with the project`)
process.exitCode=problems.length?1:0
