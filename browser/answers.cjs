// Common application questions. Match the entire prompt, including qualifications.
const gh=require('./greenhouse.cjs')
const hosts=['jobs.ashbyhq.com','jobs.lever.co','jobs.eu.lever.co','jobs.smartrecruiters.com',
 'careers.smartrecruiters.com','www.smartrecruiters.com','jobs.smartrecruiters.eu',
 'www.amazon.jobs','application.amazon.jobs','atoz.amazon','hiring.amazon.com']
function supported(url){
 if(gh.supported(url))return true
 if(!url.startsWith('https://'))return false
 const host=new URL(url).hostname
 return hosts.includes(host)||host.endsWith('.myworkdayjobs.com')
}
function normalize(s){
 return s.replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[?*✱: ]+$/,'').trim().toLowerCase()
}
const questions=new Map()
function register(key,...texts){for(const text of texts)questions.set(normalize(text),key)}
for(const [label,key] of Object.entries(gh.labels))if(key!=='ghCountry')register(key,label)
register('ghLocation','Current location','Location (city, state)','City of residence')
register('ghCountry','Phone country','Phone country code','Phone country/region')
register('ghGender','Gender','What is your gender','Gender identity','Which option best describes your gender identity')
register('ghRace','Race','Race/ethnicity','Race / ethnicity','How do you identify your racial or ethnic background')
register('ghVeteran','Protected veteran status')
register('veteranStatus','Veteran status')
register('ghOrientation','Sexual orientation')
const sponsorship="the company's sponsorship or need the company's assistance to obtain or maintain authorization to work legally in the United States? This includes, but is not limited to, H-1B visas (lottery and transfers), TN visas, E-3 visas, or other company-sponsored visas."
register('sponsorNow','Do you currently require '+sponsorship,'Do you currently require visa sponsorship','Do you require visa sponsorship to work in the United States')
register('sponsorFuture','In the future, will you require '+sponsorship,'Will you require visa sponsorship in the future')
function keyFor(question){
 const s=normalize(question)
 if(questions.has(s))return questions.get(s)
 if(/^are you (?:currently )?(?:legally )?(?:authorized|authorised|eligible) to work in (?:the )?(?:united states(?: of america)?|u\.?s\.?(?:a\.?)?)$/.test(s))return 'ghAuthorized'
 if(/^(?:will|do) you,? (?:now or in the future,? (?:require|need)|(?:require|need)) (?:employment )?(?:visa )?sponsorship(?: for (?:employment visa status|a work visa))?(?: to work in the united states)?(?: now or in the future)?$/.test(s)&&s.includes('now or in the future'))return 'ghSponsor'
}
const groups='.ashby-application-form-field-entry,.application-question,fieldset,[role=radiogroup],[data-automation-id^="formField-"]'
const title='.ashby-application-form-question-title,.application-label,legend,[data-automation-id="richText"]'
async function questionFor(el,group=false){
 return el.evaluate((e,{groups,title,group})=>{
  const node=group?e:e.closest(groups)
  const heading=node?.querySelector(title)
  if(group&&node.querySelector('fieldset,.application-question,.ashby-application-form-field-entry,[role=radiogroup]'))return ''
  const refs=e.getAttribute('aria-labelledby')?.split(/\s+/).map(id=>document.getElementById(id)?.textContent).join(' ')
  return heading?.textContent||refs||e.getAttribute('aria-label')||e.labels?.[0]?.firstChild?.textContent||''
 },{groups,title,group})
}
async function pick(group,value){
 const choices=group.locator('input[type=radio],button[type=button][aria-pressed]')
 const items=await choices.all()
 if(items.length<2||await group.locator('input:checked,[aria-pressed=true],[aria-checked=true]').count())return false
 const matches=[]
 for(const el of items){
  const label=await el.evaluate(e=>e.labels?.[0]?.textContent||e.getAttribute('aria-label')||e.textContent||e.value)
  if(normalize(label)===normalize(value))matches.push(el)
 }
 if(matches.length!==1||!await matches[0].isEnabled())return false
 const control=matches[0]
 if(await control.evaluate(e=>e.type==='radio')){
  if(await control.isVisible())await control.check({timeout:1200})
  else await (await control.evaluateHandle(e=>e.labels[0])).asElement().click({timeout:1200})
  return control.isChecked()
 }
 await control.click({timeout:1200})
 return await control.getAttribute('aria-pressed')==='true'
}
async function location(frame,el,value){
 if(!await el.isVisible()||await el.inputValue())return false
 const city=value.split(',')[0]
 await el.fill(city,{timeout:1200})
 try{
  const opts=frame.locator('[role=option]:visible,.dropdown-results > :visible')
  const exact=opts.filter({hasText:new RegExp('^'+value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$','i')})
  await exact.first().waitFor({timeout:2600})
  if(await exact.count()!==1)return false
  await exact.click({timeout:1000})
  return true
 }finally{
  if(await el.inputValue({timeout:500})===city&&city!==value)await el.fill('',{timeout:500})
 }
}
async function fillAnswers(frame,p,flags={}){
 const url=frame.url()
 if(!supported(url))return []
 const done=await gh.greenhouse(frame,p,flags)
 const get=q=>{
  const key=keyFor(q)
  if(!key||(!flags.voluntary&&(gh.voluntary.has(key)||key==='veteranStatus')))return []
  if(gh.supported(url)&&Object.hasOwn(gh.labels,q.replace(/\s+/g,' ').replace(/\s*\*\s*$/,'').trim()))return []
  return [key,p[key]]
 }
 for(const el of await frame.locator('select,input[role=combobox],input.location-input').all()){
  if(frame.url()!==url)break
  try{
   const q=await questionFor(el)
   const [key,value]=get(q)
   if(!value)continue
   const custom=key==='ghLocation'&&await el.evaluate(e=>e.matches('.location-input,.ashby-application-form-input-autocomplete'))
   if(await (custom?location(frame,el,value):gh.choose(frame,el,key,value)))done.push(q.trim())
  }catch{}
 }
 for(const group of await frame.locator(groups).all()){
  if(frame.url()!==url)break
  try{
   if(!await group.isVisible()||!await group.locator('input[type=radio],button[aria-pressed]').count())continue
   const q=await questionFor(group,true)
   const [,value]=get(q)
   if(value&&await pick(group,value))done.push(q.trim())
  }catch{}
 }
 return done
}
module.exports={supported,fillAnswers,keyFor}
