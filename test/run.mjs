// The three suites don't depend on each other, so they run side by side. All of them run, whatever one finds.
import {spawn} from 'node:child_process'
const run=file=>new Promise(done=>{
  const child=spawn(process.execPath,[file]);let out='',start=Date.now()
  child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d)
  child.on('close',(code,signal)=>{console.log(`--- ${file}: exit ${code??signal}, ${((Date.now()-start)/1000).toFixed(0)} s\n${out}`);done(code)})
})
const codes=await Promise.all(['test/engine.mjs','test/postgres.mjs','test/page.mjs'].map(run))
process.exitCode=codes.some(code=>code!==0)?1:0
