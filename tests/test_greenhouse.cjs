const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {fill}=require('../browser/review.cjs')
const {privacy,ai}=require('../browser/greenhouse.cjs')
const profile={name:'Jamie Example',ghPreferred:'Jay',ghCountry:'United States',ghLocation:'Denver, Colorado, United States',
 ghAuthorized:'Yes',ghSponsor:'Yes',ghGender:'Decline',ghSource:'Careers Website',ghRegions:'No'}
const flags={voluntary:true,privacy:true,ai:true}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:`
  <label for="preferred">Preferred First Name*</label><input id="preferred">
  <label for="country">Country*</label><div class="select__control"><span class="select__placeholder"></span><input id="country" role="combobox" aria-controls="choices"></div>
  <div id="choices" role="listbox" hidden><div role="option">Canada +1</div><div role="option">United States +1</div></div>
  <label for="city">Location (City)*</label><select id="city"><option value="">Select</option><option>Denver, Colorado, United States</option></select>
  <label for="gender">Voluntary Self-Identification of Gender*</label><select id="gender"><option value="">Select</option><option>Decline</option></select>
  <label for="work">Are you legally authorized to work in the United States?</label><select id="work"><option value="">Select</option><option>Yes</option></select>
  <label for="other">Are you legally authorized to work in the United States without sponsorship?</label><select id="other"><option value="">Select</option><option>Yes</option></select>
  <label><input type="checkbox" name="source" description="How did you hear about Twilio?">Careers Website</label>
  <label><input type="checkbox" name="a" description='${privacy}'>Acknowledge</label>
  <label><input type="checkbox" name="b" description='${ai}'>Acknowledge</label>
  <label><input type="checkbox" name="c" description="Other policy">Acknowledge</label>
  <script>
  country.onclick=()=>choices.hidden=false
  choices.onclick=e=>{country.value=e.target.innerText;choices.hidden=true}
  </script>`}))
  await page.goto('https://job-boards.greenhouse.io/twilio/jobs/1')
  const run=options=>fill(page.mainFrame(),{profile},false,false,options)
  await run({})
  assert.equal(await page.inputValue('#preferred'),'Jay')
  assert.equal(await page.inputValue('#country'),'United States +1')
  assert.equal(await page.inputValue('#city'),profile.ghLocation)
  assert.equal(await page.inputValue('#work'),'Yes')
  assert.equal(await page.inputValue('#other'),'')
  assert.equal(await page.inputValue('#gender'),'')
  assert.equal(await page.locator(':checked[type=checkbox]').count(),1)
  await page.fill('#preferred','Existing')
  await run(flags)
  assert.equal(await page.inputValue('#preferred'),'Existing')
  assert.equal(await page.inputValue('#gender'),'Decline')
  assert.equal(await page.locator(':checked[type=checkbox]').count(),3)
  assert.equal(await page.isChecked('[name=c]'),false)
  await page.goto('https://example.invalid/twilio/jobs/1')
  assert.deepEqual(await run(flags),[])
  console.log('Greenhouse dropdown, consent, scope and existing answers passed')
 }finally{await browser.close()}
})()
