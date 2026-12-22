const {openProfile}=require('./profile.cjs')
const answers=require('./answers.cjs')
function fieldsFor(p){
 const fields={}
 function add(names,value){for(const n of names.split('|'))fields[n]=value}
 const parts=p.name.split(/\s+/)
 add('first name|given name|firstname|first',parts[0])
 add('last name|family name|lastname|last',parts.length>1?parts.slice(1).join(' '):'')
 add('name|full name|your name',p.name)
 add('email|email address',p.email)
 add('phone|phone number|mobile phone',p.phone)
 add('linkedin|linkedin profile',p.linkedin)
 add('github|github profile',p.github)
 add('city',p.city?.split(',')[0])
 add('current company|current employer',p.company)
 add('current title|current job title',p.title)
 return fields
}
async function fill(frame,packet,attach,includeLetter,flags={}){
 const profile=fieldsFor(packet.profile)
 if(answers.supported(frame.url()))profile['preferred first name']=packet.profile.ghPreferred
 const done=[]
 const inputs=frame.locator('input,textarea')
 const fields=[]
 for(const el of (await inputs.all()).slice(0,150)){
  const info=await el.evaluate(e=>({
   type:e.type,skip:e.getAttribute('role')==='combobox'||e.disabled||e.readOnly||!!e.value||!!e.closest('[inert],[aria-hidden=true]'),
   label:e.closest('.application-question')?.querySelector('.application-label')?.innerText||e.labels?.[0]?.innerText||e.getAttribute('aria-label')||e.placeholder||e.name||e.id||'',
   name:e.name+' '+e.id,auto:e.autocomplete
  })).catch(()=>null)
  if(!info||info.skip||!['text','textarea','tel','email','url','file'].includes(info.type))continue
  if(/password|username|otp|captcha|honeypot/i.test(info.name+info.auto))continue
  const normalize=x=>x.toLowerCase().replace(/^applicant[_-]/,'').replace(/[_*✱?:–-]/g,' ').replace(/\s+/g,' ').trim().replace(/ ?\(optional\)$/,'').replace(/ url$/,'')
  const label=normalize(info.label)
  if(info.type==='file'){
   if(attach&&(/^(upload |attach |your )?(resume|résumé|cv|resume \/ cv|resume\/cv)$/.test(label)||/^(resume|cv)( (resume|cv))?$/i.test(info.name.trim())))fields.push({el,file:true,label:'Résumé'})
   continue
  }
  if(!await el.isVisible())continue
  const value=Object.hasOwn(profile,label)?profile[label]:includeLetter&&label==='cover letter'?packet.letter:null
  if(value)fields.push({el,value,label})
 }
 if(!fields.some(x=>x.file||/name|first|last/.test(x.label))&&fields.length<2&&!frame.url().startsWith('https://job-boards.greenhouse.io/'))fields.length=0
 for(const f of fields){
  try{
   if(await f.el.inputValue({timeout:800}))continue
   if(f.file){
    if(fields.filter(x=>x.file).length!==1)continue
    await f.el.setInputFiles({name:'Resume.pdf',mimeType:'application/pdf',buffer:Buffer.from(packet.pdf,'base64')},{timeout:3000})
   }else await f.el.fill(f.value,{timeout:1500})
   if(f.label==='preferred first name')await f.el.blur()
   done.push(f.label)
  }catch{}
 }
 return done.concat(await answers.fillAnswers(frame,packet.profile,flags))
}
async function run(packet,context){
 context=context||await openProfile()
 const browser=context.browser()
 const origin='http://127.0.0.1:8743'
 const monitor=await require('./monitor.cjs').watch(context,packet,async files=>{
  const r=await fetch(origin+'/confirmed',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify([packet.key,'Applied',files])})
  if(!r.ok)throw Error('Could not record application')
  await panel.evaluate(()=>document.querySelector('#status').textContent='Confirmation detected. Check Applied in Job Finder for archived files.').catch(()=>{})
 })
 const approval=require('./approval.cjs').approvals(monitor,async()=>{
  const reply=await fetch(origin+'/tracking',{signal:AbortSignal.timeout(3000)})
  if(!reply.ok)throw Error('Cannot verify application history')
  const record=(await reply.json())[packet.key]
  return !!record?.submitted||['Applied','Interview','Offer','Rejected'].includes(record?.state)
 })
 const job=await context.newPage()
 for(const page of context.pages())if(page!==job)await page.close()
 monitor.select(job.mainFrame())
 const panel=await browser.newPage({viewport:null})
 // Only this independent local page receives bindings. No employer page has access.
 const targets=new Map()
 const himalayas=/(^|\.)himalayas\.app$/i.test(new URL(packet.url).hostname)
 panel.on('framenavigated',()=>{if(panel.url()!=='about:blank')panel.close().catch(()=>{})})
 if(himalayas)await panel.exposeFunction('openEmployer',async value=>{
  if(panel.url()!=='about:blank')return false
  let u
  try{u=new URL(value)}catch{return false}
  if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||/(^|\.)himalayas\.app\.?$/i.test(u.hostname))return false
  await job.goto(u.href,{waitUntil:'domcontentloaded',timeout:25000})
  return true
 })
 await panel.exposeFunction('forms',()=>{
  approval.clear()
  targets.clear()
  for(const p of context.pages())for(const f of p.frames()){
   const u=new URL(f.url()||'about:blank')
   if(u.protocol!=='https:')continue
   if(f!==p.mainFrame()&&!/(^|\.)(myworkdayjobs\.com|greenhouse\.io|lever\.co|ashbyhq\.com|smartrecruiters\.com)$/.test(u.hostname))continue
   targets.set(String(targets.size),{f,url:f.url()})
  }
  return Array.from(targets,([id,t])=>[id,t.url,answers.supported(t.url)])
 })
 await panel.exposeFunction('prepare',async(id,expected,attach,letter,flags)=>{
  approval.clear()
  const t=targets.get(id)
  if(!t||t.url!==expected||t.f.url()!==expected)return 'Page changed. Refresh the list and check the destination.'
  monitor.select(t.f)
  const done=await fill(t.f,packet,attach,letter,flags)
  monitor.filled(done)
  const armed=done.length&&await approval.arm(t.f,expected).catch(()=>false)
  if(done.length)await t.f.page().bringToFront()
  if(armed)await panel.evaluate(url=>{
   document.querySelector('#approve').hidden=false
   document.querySelector('#destination').textContent=url
  },expected)
  return done.length?'Filled '+done.join(', ')+'. Check every field before submitting.':'No recognized empty fields. Open the application form first or complete it manually.'
 })
 await panel.exposeFunction('approveOnce',async()=>{
  if(panel.url()!=='about:blank')throw Error('Invalid panel')
  return approval.submit()
 })
 await panel.setContent(`<!doctype html><title>Job Finder · Review</title>
 <style>body{font:17px/1.6 system-ui;margin:8vh auto;max-width:740px;padding:20px;color:#17343a;background:#f4f7f6}button,select{font:inherit;border-radius:8px;padding:10px;background:white;border:1px solid #abc;max-width:100%}button{cursor:pointer}#go{background:#006c60;color:white}select{padding:12px 20px;width:100%}label,select{display:block;margin:16px 0}#address{overflow-wrap:anywhere}small{color:#47605a}</style>
 <h1>Review application</h1><h2></h2>
 ${himalayas?`<section><p>Click Apply now on Himalayas in your regular browser. Copy the employer’s public application link here. Check the employer and role before filling.</p>
 <label>Employer form URL <input id="employer" type="url" placeholder="https://…" style="width:95%;padding:10px"></label>
 <button id="openEmployerButton">Open tracked form</button></section>`:''}
 <p>Open the form in the other Chrome window first. If a verification page keeps repeating, use the employer’s direct listing from Job Finder when available. Return here, refresh the list and verify the employer and exact destination. The site may save entries or upload files immediately.</p>
 <button id="refresh">Refresh form list</button><select aria-label="Application page"></select><small id="address"></small>
 <label><input type="checkbox" id="pdf"> Attach tailored résumé PDF</label>
 <label><input type="checkbox" id="letter"> Include cover letter text</label>
 <section id="greenhouse" hidden>
 <small>This form uses your saved answers under Profile &amp; search. Check all selections before submitting.</small>
 <label><input type="checkbox" id="voluntary"> Include my saved voluntary self-identification answers</label>
 <div id="twilio" hidden>
 <label><input type="checkbox" id="privacy"> Acknowledge Twilio’s Applicant Privacy Policy</label>
 <label><input type="checkbox" id="ai"> I have read and understood the Candidate AI Responsible Use Policy and confirm my application materials reflect my own work and experience. Check Twilio’s acknowledgment.</label>
 </div></section>
 <button id="go" disabled>Fill empty fields</button><p id="status"></p>
 <small>Review all answers and files on the employer page. Return here to approve once if available, or submit manually. Keep the confirmation page open until recorded. Close both windows before starting another job.</small>
 <p id="destination" style="overflow-wrap:anywhere"></p>
 <button hidden id="approve" style="background:#00685d;color:white">Approve and submit this application</button>
 <script>
 const select=document.querySelector('select'),go=document.querySelector('#go'),note=document.querySelector('#status')
 const approve=document.querySelector('#approve')
 function resetApproval(){approve.hidden=true;document.querySelector('#destination').textContent=''}
 approve.onclick=async event=>{
  if(!event.isTrusted||approve.hidden)return
  resetApproval()
  try{note.textContent=await approveOnce()}
  catch{note.textContent='Could not verify submission. Check the employer page and Applied before trying again.'}
 }
 select.onchange=()=>{
 const address=select.selectedOptions[0].text
 document.querySelector('#greenhouse').hidden=select.selectedOptions[0].dataset.saved!=='true'
 document.querySelector('#twilio').hidden=!address.startsWith('https://job-boards.greenhouse.io/twilio/')
 for(const input of document.querySelectorAll('#greenhouse input'))input.checked=false
 resetApproval();go.disabled=!select.value;document.querySelector('#address').textContent=select.selectedOptions[0].text}
 document.querySelector('#refresh').onclick=async()=>{
 const rows=await forms()
 select.replaceChildren(new Option('Choose application page',''),...rows.map(([id,url,saved])=>{const option=new Option(url,id);option.dataset.saved=saved;return option}))
 select.onchange()
 }
 const openButton=document.querySelector('#openEmployerButton')
 if(openButton)openButton.onclick=async()=>{
  openButton.disabled=true
  try{
   const ok=await openEmployer(document.querySelector('#employer').value)
   note.textContent=ok?'Select the employer form above.':'Use the HTTPS employer URL after leaving Himalayas.'
   if(ok)await document.querySelector('#refresh').onclick()
  }catch{note.textContent='Could not open the form. Use your regular browser and Mark applied after confirmation.'}
  finally{openButton.disabled=false}
 }
 go.onclick=async()=>{
 resetApproval()
 go.disabled=true
 try{note.textContent=await prepare(select.value,select.selectedOptions[0].text,document.querySelector('#pdf').checked,document.querySelector('#letter').checked,Object.fromEntries([...document.querySelectorAll('#greenhouse input')].map(e=>[e.id,e.checked])))}
 catch{note.textContent='Could not fill. Review the application manually.'}
 finally{go.disabled=false}
 }
 </script>`)
 await panel.locator('h2').evaluate((e,t)=>e.textContent=t,packet.company+' · '+packet.title)
 if(!himalayas)await job.goto(packet.url,{waitUntil:'domcontentloaded',timeout:25000}).catch(()=>{})
 await panel.evaluate(()=>document.querySelector('#refresh').onclick())
 await panel.bringToFront()
 const close=()=>setTimeout(()=>{if(!context.pages().length&&panel.isClosed())context.close().catch(()=>{})},500)
 context.on('page',p=>p.on('close',close))
 job.on('close',close)
 panel.on('close',close)
 return {job,monitor,panel}
}
module.exports={fill,run}
if(require.main===module)run(JSON.parse(require('fs').readFileSync(0,'utf8'))).catch(e=>{console.error(e.message);process.exit(1)})
