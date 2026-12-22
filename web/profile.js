let person={}
const setup=document.createElement('dialog')
document.body.append(setup)
const prompts={name:'Full name *',email:'Email *',phone:'Phone',city:'Home city',company:'Current employer',title:'Current job title',linkedin:'LinkedIn URL',github:'GitHub URL',roles:'Target job titles or keywords *',locations:'Locations to include',exclude:'Exclude titles containing',skills:'Skills you have',highlight:'Achievement to include in cover letters',text:'Résumé body for PDFs *'}
setup.innerHTML=`<form id="preferences"><h2>Your local profile</h2>
<p>One applicant per installation. Changes affect future searches and applications. Your tracker stays in this folder.</p>
<label>Import résumé · PDF, DOCX, TXT or MD, up to 8 MB<input type="file" accept=".pdf,.docx,.txt,.md" id="upload"></label>
<p id="notice" role="status">Or paste your résumé below. Check the imported text and remove duplicate contact lines.</p>
<div class="pair">${Object.entries(prompts).map(([k,v])=>`<label>${v}${k==='text'||k==='highlight'?`<textarea name="${k}" ${k==='text'?'required':''}></textarea>`:`<input name="${k}" ${k==='email'?'type="email"':''} ${v.endsWith('*')?'required':''}>`}</label>`).join('')}</div>
<p>Separate roles, locations, exclusions and skills with commas. Each role matches a phrase in the job title. Leave locations empty for remote only.</p>
<label>Also include remote listings<select name="remote"><option value="">No additional listings</option><option value="us">US remote</option><option value="any">Remote anywhere · check eligibility</option></select></label>
<label>Default sponsorship filter<select name="visa"><option value="all">All listings</option><option value="likely">Sponsorship signals</option><option value="conditional">Conditional / transfers</option><option value="h1b">Explicit H-1B only</option></select></label>
<details><summary>Application autofill answers</summary><p>Saved locally. Leave blank to skip. Use the exact option text. Voluntary answers require a separate choice in Review application.</p><div class="pair"><label>Preferred first name<input name="ghPreferred"></label>
<label>Phone country (full name)<input name="ghCountry"></label>
<label>Location (city, state, country)<input name="ghLocation"></label>
<label>Legally authorized to work in the US?<select name="ghAuthorized"><option value="">Skip</option><option>Yes</option><option>No</option></select></label>
<label>Require visa sponsorship now or later?<select name="ghSponsor"><option value="">Skip</option><option>Yes</option><option>No</option></select></label>
<label>Current visa sponsorship (separate question)<select name="sponsorNow"><option value="">Skip</option><option>Yes</option><option>No</option></select></label>
<label>Future visa sponsorship (separate question)<select name="sponsorFuture"><option value="">Skip</option><option>Yes</option><option>No</option></select></label>
<label>Citizen or resident of Cuba, Iran, North Korea, Syria or Crimea Region of Ukraine?<select name="ghRegions"><option value="">Skip</option><option>Yes</option><option>No</option></select></label>
<label>Twilio · How did you hear about us?<input name="ghSource"></label>
<label>Gender<input name="ghGender"></label>
<label>Race / ethnicity<input name="ghRace"></label>
<label>Veteran status (general)<input name="veteranStatus"></label>
<label>Protected veteran status<input name="ghVeteran"></label>
<label>Sexual orientation<input name="ghOrientation"></label>
</div></details>
<p id="issue" role="alert"></p><button class="primary">Save and search</button> <button type="button" id="cancel">Cancel</button></form>`
const prefs=setup.querySelector('form')
function populate(values){for(const [k,v] of Object.entries(values))if(prefs.elements.namedItem(k))prefs.elements.namedItem(k).value=v}
function editProfile(){
 prefs.reset();populate(person);setup.showModal()
}
document.getElementById('editProfile').onclick=editProfile
setup.querySelector('#cancel').onclick=()=>setup.close()
setup.querySelector('#upload').onchange=async e=>{
 const f=e.target.files[0]
 if(!f)return
 const save=prefs.querySelector('.primary')
 save.disabled=true
 try{
  if(f.size>8000000)throw Error()
  const bytes=await new Promise((resolve,reject)=>{
   const r=new FileReader()
   r.onload=()=>resolve(r.result.split(',')[1])
   r.onerror=reject;r.readAsDataURL(f)
  })
  const values=await request('/import',{ext:f.name.split('.').pop(),bytes})
  populate(values)
  $('notice').textContent='Imported. Check your name, contact details and extracted text. Enter the roles and skills you want to match.'
 }catch{$('notice').textContent='Could not extract text. Paste the résumé below or use a text-based file under 8 MB.'}
 finally{save.disabled=false}
}
prefs.onsubmit=async e=>{
 e.preventDefault()
 const p=Object.fromEntries(new FormData(prefs))
 if(!p.locations.trim()&&!p.remote){$('issue').textContent='Add a location or choose a remote option.';return}
 try{await request('/profile',p);location.reload()}catch{$('issue').textContent='Check required fields and try again.'}
}
async function startProfile(){
 person=await request('/profile')
 if(!person.name){editProfile();return}
 $('identity').textContent=person.name
 $('criteria').textContent=[person.locations,person.remote==='us'?'US remote':person.remote?'Remote anywhere':'','Checks every 6 hours'].filter(Boolean).join(' · ')
 $('visa').value=person.visa||'all'
 await load()
}
