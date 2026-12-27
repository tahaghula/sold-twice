// The page as a static host serves it.
import {createServer} from 'node:http'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {join,normalize} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('..',import.meta.url)),type={html:'text/html; charset=utf-8',mjs:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png'}
export async function serve(port=0){
  const server=createServer((req,res)=>{const path=normalize(join(root,decodeURIComponent(req.url.split('?')[0]).replace(/\/$/,'/index.html')))
    if(!path.startsWith(normalize(root))||!existsSync(path)||!statSync(path).isFile())return res.writeHead(404).end()
    res.writeHead(200,{'content-type':type[path.split('.').at(-1)]??'application/octet-stream'});res.end(readFileSync(path))})
  await new Promise(r=>server.listen(port,'127.0.0.1',r));return {url:`http://127.0.0.1:${server.address().port}/`,close:()=>{server.closeAllConnections();server.close()}}
}
if(process.argv[1]===fileURLToPath(import.meta.url))console.log((await serve(+process.argv[2]||4320)).url)
