// Draws share.png, the picture for shared links and the README, from the page itself.
import {chromium} from 'playwright-core'
import {serve} from '../test/serve.mjs'
const site=await serve(), browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
const p=await browser.newPage({viewport:{width:1200,height:630}})
await p.goto(site.url)
for(const i of [0,1,0,1,1,1,0,0])await p.click(`[data-who="${i}"]`)
await p.addStyleTag({content:'.top,#every,#compare,footer,.panel:nth-child(-n+4),.end button{display:none!important}main{padding:22px 26px!important}.page>li{min-height:270px!important}.end{grid-column:span 4!important}.end h2{font-size:76px}.end p{font-size:29px}.end svg{max-height:270px!important}'})
await p.evaluate(()=>{scrollTo(0,0);return Promise.all(document.getAnimations().map(a=>a.finished))})
await p.screenshot({path:'share.png'});await browser.close();site.close()
