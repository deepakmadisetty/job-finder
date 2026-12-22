const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {run}=require('../browser/review.cjs')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 p.setDefaultTimeout(5000)
 await p.goto('http://127.0.0.1:8743/')
 await p.waitForSelector('.job')
 await p.selectOption('#source','Himalayas')
 await p.fill('#query','Premier')
 await p.locator('.job').first().click()
 const a=p.getByText('1 · Open Himalayas')
 const url=await a.getAttribute('href')
 assert.equal(new URL(url).hostname,'himalayas.app')
 assert.match(url,/premier-inc/)
 assert.match(await p.locator('#prepare').innerText(),/Track employer/)
 console.log('Verified dashboard link',url)
 chromium.launch=async()=>b
 const original=b.newContext.bind(b)
 const hits=[]
 b.newContext=async opts=>{
  const c=await original(opts)
  await c.route('**/*',r=>{hits.push(r.request().url());return r.fulfill({contentType:'text/html',body:'<input name="first_name"><input name="email">'})})
  return c
 }
 const {job,panel}=await run({profile:{name:'Jamie Example',email:'jamie@example.com'},url,company:'Premier Inc.',title:'Senior Site Reliability Engineer'},await b.newContext())
 panel.setDefaultTimeout(5000)
 assert.equal(job.url(),'about:blank')
 await panel.fill('#employer',url)
 await panel.click('#openEmployerButton')
 await panel.waitForSelector('#status:not(:empty)')
 assert.equal(hits.length,0)
 await panel.fill('#employer','https://example.invalid/application')
 await panel.click('#openEmployerButton')
 await panel.selectOption('select','0')
 await panel.click('#go')
 await job.waitForFunction(()=>document.querySelector('input').value==='Jamie',null,{timeout:4000})
 console.log('Employer handoff and fill passed',hits)
 }finally{await b.close()}
})()
