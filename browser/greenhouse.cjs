// Exact question and answer matches only. Never infer an answer from the résumé.
const labels={
 'Country':'ghCountry',
 'Location (City)':'ghLocation',
 'Are you legally authorized to work in the United States?':'ghAuthorized',
 'Will you now or in the future require sponsorship for employment visa status (e.g., H-1B visa status)?':'ghSponsor',
 'Please indicate whether you are either a citizen or resident of any of the following countries: Cuba, Iran, North Korea, Syria or Crimea Region of Ukraine.':'ghRegions',
 'Voluntary Self-Identification of Gender':'ghGender',
 'Voluntary Self-Identification of Race/Ethnicity':'ghRace',
 'Protected Veteran Status':'ghVeteran',
 'Voluntary Self-Identification of Sexual Orientation':'ghOrientation'
}
const voluntary=new Set(['ghGender','ghRace','ghVeteran','ghOrientation'])
const privacy='By clicking the "Acknowledge" button, you acknowledge that Twilio processes data in accordance with the Twilio Applicant Privacy Policy.'
const ai='By checking this box, I confirm I have read, reviewed and understood the guidelines outlined in the Candidate AI Responsible Use Policy. I affirm that all the information and materials I submit throughout my application and candidacy will reflect my own work and experience.'
const clean=s=>s.replace(/\s+/g,' ').replace(/\s*\*\s*$/,'').trim()
function supported(url){
 return url.startsWith('https://job-boards.greenhouse.io/')
}
async function choose(frame,el,key,value){
 const country=key==='ghCountry',city=key==='ghLocation'
 if(!await el.isVisible()||!await el.isEnabled())return false
 const empty=await el.evaluate(e=>{
  if(e.value)return false
  if(e.tagName==='SELECT')return true
  const box=e.closest('.select__control')||e.parentElement
  return !box.querySelector('.select__single-value,.select__multi-value,.select__value-container--has-value') &&
   (!!box.querySelector('.select__placeholder')||e.getAttribute('aria-invalid')==='true')
 })
 if(!empty)return false
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 const name=country&&value==='United States'
  ? /^(?:🇺🇸\s*)?(?:United States(?: of America)?(?:\s*\(?\+1\)?)?|\+1\s*United States)$/i
  : new RegExp('^'+escape(value)+'$','i')
 if(await el.evaluate(e=>e.tagName==='SELECT')){
  const opts=el.getByRole('option',{name,includeHidden:true})
  if(await opts.count()!==1)return false
  await el.selectOption(await opts.elementHandle(),{timeout:1500})
  return true
 }
 await el.click({timeout:1500})
 try{
  if(city||country)await el.fill(city?value.split(',')[0]:value,{timeout:1500})
  const id=await el.getAttribute('aria-controls')
  const list=id&&/^[\w-]+$/.test(id)?frame.locator('[id="'+id+'"]'):frame.getByRole('listbox')
  const options=list.getByRole('option',{name})
  await options.first().waitFor({state:'visible',timeout:city?4500:1500})
  if(await options.count()!==1)return false
  await options.click({timeout:1500})
  return true
 }finally{
  if(await el.getAttribute('aria-expanded',{timeout:400}).catch(()=>null)==='true'){
   await el.press('Escape',{timeout:400}).catch(()=>{})
  }
 }
}
async function greenhouse(frame,p,flags={}){
 const done=[],url=frame.url()
 if(!supported(url))return done
 const twilio=new URL(url).pathname.startsWith('/twilio/')
 for(const el of await frame.locator('input[role=combobox],select').all()){
  if(frame.url()!==url)break
  try{
   const question=clean(await el.evaluate(e=>e.labels?.[0]?.textContent||e.getAttribute('aria-label')||''))
   if(!Object.hasOwn(labels,question))continue
   const key=labels[question]
   if(!p[key]||(voluntary.has(key)&&!flags.voluntary))continue
   if(await choose(frame,el,key,p[key]))done.push(question)
  }catch{} // Unavailable or ambiguous controls stay manual.
 }
 if(twilio)for(const el of await frame.locator('input[type=checkbox][description]').all()){
  if(frame.url()!==url)break
  try{
   const info=await el.evaluate(e=>({
    question:e.getAttribute('description'),label:e.labels?.[0]?.textContent||'',
    taken:e.checked||e.disabled||Array.from(document.querySelectorAll('input[type=checkbox]:checked')).some(x=>x.name&&x.name===e.name)
   }))
   if(info.taken)continue
   const source=info.question==='How did you hear about Twilio?'&&p.ghSource===clean(info.label)&&p.ghSource
   const policy=clean(info.label)==='Acknowledge'&&
    ((info.question===privacy&&flags.privacy)||(info.question===ai&&flags.ai))
   if(!source&&!policy)continue
   const label=await el.evaluateHandle(e=>e.labels[0])
   await label.asElement().click({timeout:1200})
   if(await el.isChecked())done.push(source?'Referral source':info.question===privacy?'Twilio privacy':'Twilio AI policy')
  }catch{}
 }
 return done
}
module.exports={greenhouse,supported,privacy,ai,choose,labels,voluntary}
