const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {openProfile}=require('../browser/profile.cjs')
const {run}=require('../browser/review.cjs')
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'Job Finder Test '))
const url='https://example.invalid/jobs/123'
const packet={key:'example',company:'Example',title:'Engineer',url,profile:{name:'Jamie Example',email:'test@example.invalid'}}
;(async()=>{
 let context
 try{
  context=await openProfile(dir,true)
  const route=c=>c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<form onsubmit="event.preventDefault();window.count=(window.count||0)+1"><input name="first_name"><input name="email"><button>Submit application</button></form>'}))
  await route(context)
  const page=await context.newPage()
  await page.goto(url)
  await page.evaluate(()=>localStorage.setItem('example-preference','yes'))
  await context.close()
  context=await openProfile(dir,true)
  await route(context)
  const mock=await context.newPage()
  await mock.goto(url)
  const guard=require('../browser/approval.cjs').approvals({tick:async()=>{},attempted:()=>false},async()=>duplicate)
  const arm=()=>guard.arm(mock.mainFrame(),url)
  let duplicate=true
  assert.ok(await arm())
  assert.match(await guard.submit(),/Already recorded/)
  duplicate=false
  assert.ok(await arm())
  await mock.evaluate(()=>document.querySelector('input').required=true)
  assert.match(await guard.submit(),/incomplete/)
  await mock.evaluate(()=>document.querySelector('input').required=false)
  assert.ok(await arm())
  await mock.evaluate(()=>document.querySelector('form').action='/changed')
  assert.match(await guard.submit(),/changed/)
  await mock.evaluate(()=>document.querySelector('button').insertAdjacentHTML('afterend','<button>Send application</button>'))
  assert.equal(await arm(),false)
  assert.equal(await mock.evaluate(()=>window.count),undefined)
  await mock.close()
  global.fetch=async endpoint=>{
   assert.equal(endpoint,'http://127.0.0.1:8743/tracking')
   return {ok:true,json:async()=>({})}
  }
  const {panel,job}=await run(packet,context)
  assert.equal(await job.evaluate(()=>localStorage.getItem('example-preference')),'yes')
  panel.setDefaultTimeout(4000)
  await panel.selectOption('select','0')
  await panel.click('#go')
  await panel.waitForSelector('#approve')
  assert.equal(await job.evaluate(()=>window.count),undefined)
  await panel.click('#approve')
  await job.waitForFunction(()=>window.count===1,null,{timeout:4000})
  await panel.evaluate(()=>approveOnce())
  assert.equal(await job.evaluate(()=>window.count),1)
  console.log('Profile persistence and single approval passed')
 }finally{
  if(context)await context.close()
  fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:300})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
