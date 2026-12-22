const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {run}=require('../browser/review.cjs')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 chromium.launch=async()=>browser
 const original=browser.newContext.bind(browser)
 browser.newContext=async options=>{
 const c=await original(options)
 await c.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<form><input name="first_name"><input type="email" name="email"></form>'}))
 return c
 }
 await run({profile:{name:'Jamie Example',email:'jamie@example.com'},company:'Example',title:'Engineer',url:'https://test.invalid/application'},await browser.newContext())
 const [form,panel]=browser.contexts().map(c=>c.pages()[0])
 await panel.selectOption('select','0',{timeout:3000})
 await panel.click('#go',{timeout:3000})
 await form.waitForFunction(()=>document.querySelector('input').value==='Jamie'&&document.querySelector('[name=email]').value!=='',null,{timeout:3000})
 assert.equal(await form.inputValue('[name=email]'),'jamie@example.com')
 console.log('Review window passed')
 }finally{await browser.close()}
})()
