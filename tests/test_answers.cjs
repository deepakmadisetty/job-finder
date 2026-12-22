const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {fill}=require('../browser/review.cjs')
const {keyFor}=require('../browser/answers.cjs')
const profile={name:'Jordan Example',email:'j@example.invalid',ghAuthorized:'Yes',ghSponsor:'Yes',sponsorNow:'Yes',
 ghGender:'Decline',ghRace:'Asian',ghVeteran:'I am not a protected veteran',ghLocation:'Denver, Colorado, United States'}
const work='Are you legally eligible to work in the United States?'
const combined='Will you now or in the future require visa sponsorship?'
const radios=(id,q)=>`<fieldset id="${id}"><legend>${q}</legend><label><input name="${id}" type=radio>Yes</label><label><input name="${id}" type=radio>No</label></fieldset>`
const form=`<form>
<div class="application-question"><label><div class="application-label">Full name ✱</div><input id="full"></label></div>
<div class="application-question"><div class="application-label">${work}✱</div><label><input id="auth" name="auth" type=radio>Yes</label><label><input type=radio name="auth">No</label></div>
<div class="ashby-application-form-field-entry"><label class="ashby-application-form-question-title">${combined}</label>
<div role="group"><button type=button aria-pressed=false onclick="this.setAttribute('aria-pressed','true')">Yes</button><button type=button aria-pressed=false>No</button></div></div>
${radios('now','Do you currently require visa sponsorship?')}
${radios('future','Will you require visa sponsorship in the future?')}
${radios('negative','Are you authorized to work in the US without sponsorship?')}
<label for="gender">Gender</label><select id="gender"><option value="">Select</option><option>Decline</option></select>
<label for="race">Race</label><select id="race"><option value="">Select</option><option>South Asian</option></select>
<label for="vet">Veteran status</label><select id="vet"><option value="">Select</option><option>I am not a veteran</option></select>
<label><input type="checkbox">I accept the policy</label>
</form>`
;(async()=>{
 assert.equal(keyFor('Are you legally authorized to work in Canada?'),undefined)
 assert.equal(keyFor('Will you now or in the future require sponsorship for employment visa status?'),'ghSponsor')
 assert.equal(keyFor("In the future, will you require the company’s sponsorship or need the company’s assistance to obtain or maintain authorization to work legally in the United States? This includes, but is not limited to, H-1B visas (lottery and transfers), TN visas, E-3 visas, or other company-sponsored visas.✱"),'sponsorFuture')
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  page.setDefaultTimeout(3000)
  await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:form}))
  for(const host of ['jobs.lever.co','jobs.ashbyhq.com','jobs.smartrecruiters.com','company.wd5.myworkdayjobs.com','www.amazon.jobs']){
   await page.goto('https://'+host+'/apply')
   await fill(page.mainFrame(),{profile})
   assert.equal(await page.inputValue('#full'),profile.name)
   assert.ok(await page.isChecked('#auth'))
   assert.equal(await page.locator('button[aria-pressed=true]').innerText(),'Yes')
   assert.ok(await page.isChecked('#now input:first-of-type >> nth=0'))
   assert.equal(await page.locator('#future :checked,#negative :checked').count(),0)
   assert.equal(await page.inputValue('#gender'),'')
   await page.locator('#now input').last().check()
   await fill(page.mainFrame(),{profile:{...profile,sponsorFuture:'No'}},false,false,{voluntary:true})
   assert.ok(await page.locator('#now input').last().isChecked())
   assert.ok(await page.locator('#future input').last().isChecked())
   assert.equal(await page.inputValue('#gender'),'Decline')
   assert.equal(await page.inputValue('#race'),'')
   assert.equal(await page.inputValue('#vet'),'')
   assert.equal(await page.isChecked('[type=checkbox]'),false)
  }
  await page.goto('https://jobs.lever.co.example.invalid/apply')
  await fill(page.mainFrame(),{profile},false,false,{voluntary:true})
  assert.equal(await page.isChecked('#auth'),false)
  console.log('Cross-board answers and manual fallbacks passed')
 }finally{await browser.close()}
})()
