const {fill}=require('../browser/review.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 await page.setContent(`<form onsubmit="window.submitted=true;return false">
 <label>First Name*<input id="f"></label><input name="last_name"><input name="email" value="keep">
 <input type="checkbox" name="consent"><input type="text" name="sponsorship">
 <input type="file" id="resume"><input type="file" id="cover"><textarea aria-label="Cover letter"></textarea>
 <button type="submit">Submit</button></form>`)
 const packet={profile:{name:'Jamie Example',email:'jamie@example.com'},pdf:Buffer.from('test').toString('base64'),letter:'review'}
 assert.equal((await fill(page,packet,false,false)).length,2)
 assert.equal(await page.inputValue('#f'),'Jamie')
 assert.equal(await page.inputValue('[name=email]'),'keep')
 assert.equal(await page.inputValue('#resume'),'')
 assert.equal((await fill(page,packet,true,true)).length,2)
 assert.match(await page.inputValue('#resume'),/Resume.pdf/)
 assert.equal(await page.inputValue('#cover'),'')
 assert.equal(await page.inputValue('textarea'),'review')
 assert.equal(await page.inputValue('[name=sponsorship]'),'')
 assert.equal(await page.isChecked('[name=consent]'),false)
 assert.equal(await page.evaluate(()=>window.submitted),undefined)
 console.log('Review form passed')
 }finally{await browser.close()}
})()
