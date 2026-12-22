const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let data, tab='Inbox', selected, rows=[]
const state=id=>data.states[id]?.state||'Inbox'
async function request(path,payload){
 const res=await fetch(path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})
 if(!res.ok)throw Error('Request failed. Check the local service.')
 return res.json()
}
window.onunhandledrejection=e=>$('error').textContent=e.reason.message
function draft(j){
 const focus=j.skills.slice(0,3).join(', ')
 return [`Dear ${j.company} hiring team,`,`I’m applying for the ${j.title} position.${person.title?' My current role is '+person.title+(person.company?' at '+person.company:'')+'.':''}`,person.highlight,focus?'I’d welcome a conversation about how my experience with '+focus+' could support your team.':'I’d welcome the chance to discuss the role and my experience.', 'Best,\n'+person.name].filter(Boolean).join('\n\n')
}
function days(j){
 return j.posted?Math.floor((Date.parse(data.time.slice(0,10))-Date.parse(j.posted))/86400000):Infinity
}
const labels={
 h1b:'Explicit H-1B offer',visa:'Visa sponsorship offered',conditional:'Conditional / transfer',
 history:'H-1B filing history',blocked:'Eligibility restriction',unknown:'Unknown'
}
function eligible(j){
 const filter=$('visa').value
 return filter==='all'||filter===j.visa||(filter==='likely'&&['history','conditional','visa','h1b'].includes(j.visa))
}
function proof(j){
 const filings=Object.entries(j.history||{}).map(([name,n])=>esc(name)+' ('+n+')').join(', ')
 const note={
 h1b:'Check whether the offer covers your transfer.',
 visa:'The posting does not confirm H-1B transfer eligibility.',
 history:'Past filings do not guarantee support for this opening.',
 conditional:'Confirm eligibility with the employer before applying.',
 blocked:'Check the restriction before applying.',
 unknown:'No confirmed sponsorship. Ask the employer.'
 }[j.visa]
 return `<div class="proof"><strong class="${j.visa}">${labels[j.visa]||'Unclassified'}</strong>
 ${j.evidence?'<p>“'+esc(j.evidence)+'”</p>':''}
 ${filings?'<p>FY2026 certified H-1B labor condition applications in computer and mathematical occupations · '+filings+' · <a target="_blank" rel="noreferrer" href="https://www.dol.gov/agencies/eta/foreign-labor/performance">DOL data</a></p>':''}
 <small>${note||''} Employer matches are name-based.</small></div>`
}
function rank(j){
 const age=days(j)
 const freshness=age<7?14:age<14?10:age<30?5:age>90?-9:0
 const specialist=/client platform|machine learning|atlassian|desktop|salesforce|embedded|firmware/i.test(j.title)?16:0
 return Math.max(0,j.score+freshness-specialist+({h1b:22,visa:14,conditional:6,blocked:-50}[j.visa]||0))
}
function render(){
 activity()
 const all=Object.entries(data.jobs).filter(([id,j])=>state(id)!=='Inbox'||(j.status==='open'&&!j.duplicate&&eligible(j)))
 $('tabs').innerHTML=['Inbox','Saved','Applied','Hidden'].map(t=>`<button class="${t===tab?'active':''}" data-tab="${t}">${t} · ${all.filter(([id])=>(t==='Applied'?stages.includes(state(id)):state(id)===t)).length}</button>`).join('')
 const q=$('query').value.trim().toLowerCase()
 rows=all.filter(([id,j])=>fits(id)&&(!$('source').value||j.source===$('source').value||j.copies?.some(c=>c.source===$('source').value))&&(!$('age').value||days(j)<Number($('age').value))&&(!$('track').value||j.track===$('track').value)&&[j.title,j.company,j.place,...j.skills].join(' ').toLowerCase().includes(q))
 $('visa').disabled=tab!=='Inbox'
 const open=Object.values(data.jobs).filter(j=>j.status==='open')
 $('summary').textContent=rows.length+' shown · '+open.filter(j=>j.duplicate).length+' duplicates grouped · '+open.filter(j=>!j.duplicate&&j.visa==='blocked').length+' restricted · '+(tab==='Inbox'?'History ≠ confirmed sponsorship':'Sponsorship filter applies to inbox only')
 rows.sort(([,a],[,b])=>($('sort').selectedIndex?b.posted.localeCompare(a.posted):0)||rank(b)-rank(a)||b.posted.localeCompare(a.posted))
 if(tab==='Applied')rows.sort(([a],[b])=>(data.states[b].submitted||data.states[b].date).localeCompare(data.states[a].submitted||data.states[a].date))
 if(!rows.some(([id])=>id===selected))selected=rows[0]?.[0]
 $('list').innerHTML=rows.map(([id,j],i)=>`<button class="job ${id===selected?'selected':''}" data-i="${i}"><div class="row"><strong class="grow">${esc(j.company)}</strong><span class="tag">${rank(j)} pts</span></div><b>${esc(j.title)}</b>${tab==='Applied'?'<small>'+state(id)+' · '+data.states[id].date+(due(data.states[id])?' · Follow up':'')+'</small>':''}<div class="badge ${j.visa}">${labels[j.visa]||"Unclassified"} · ${esc(j.source)}${j.copies?.length?" +"+j.copies.length:""}</div><small>${esc(j.place)}</small><small>${j.status==='open'?esc(j.skills.slice(0,4).join(' · ')||j.track):j.status}</small></button>`).join('')||'No matches in this view.'
 show()
}
function show(){
 const j=data.jobs[selected], d=$('detail')
 d.scrollTop=0
 if(!j){d.textContent='Choose another view or clear your filters.';return}
 const st=state(selected)
 const him=j.source==="Himalayas"
 d.innerHTML=`<p class="muted">${esc(j.company)} · ${j.posted?'Posted '+esc(j.posted):'Found '+j.first.slice(0,10)} ${st==='Inbox'?'':' · '+st+' '+data.states[selected].date}</p>
 <h2>${esc(j.title)}</h2><p>${esc(j.place)}</p>
 ${record(data.states[selected])}
 ${j.status!=='open'?'<p class="warn">Listing inactive or unavailable. Check with the employer.</p>':''}
 <div class="row"><a href="/resume/${encodeURIComponent(selected)}" target="_blank">Preview tailored PDF</a>
 <a href="/resume/${encodeURIComponent(selected)}" download="Resume.pdf">Download PDF</a>
 ${him&&!stages.includes(st)?`<a class="primary" href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">1 · Open Himalayas ↗</a>`:''}
 ${j.status==='open'&&!stages.includes(st)&&him?'<button id="prepare">2 · Track employer form</button>':j.status==='open'&&!stages.includes(st)?'<button class="primary" id="prepare">Prepare application</button>':''}</div>
 <p class="muted" id="helper">${stages.includes(st)?'Submitted files appear in the history above. Preview and Download generate a fresh résumé.':him?'Open Himalayas in your usual browser, click Apply now and copy the employer form URL. Choose Track employer form and paste it in the review window. If the form only works in your regular browser, finish there and use Mark applied.':'Prepare uses a separate Job Finder Chrome profile that remembers sign-ins. Close both helper windows before opening the next job. Check Applied after submission. For external tabs, attach your files below and use Mark applied.'} You choose when to fill and attach files. Sites may save data immediately.</p>
 <div class="row">${him&&!stages.includes(st)?'':`<a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">Open application ↗</a>`}
 ${stages.includes(st)?'':['Saved','Applied','Hidden','Inbox'].filter(t=>t!==st).map(t=>`<button data-move="${t}">${{Saved:'Save',Applied:'Mark applied',Hidden:'Hide',Inbox:'Restore'}[t]}</button>`).join('')}</div>
 ${filesPanel()}
 <p class="muted">Source · ${esc(j.source)}${j.copies?.length?' · '+j.copies.length+' duplicate(s) grouped':''}</p>
 ${j.copies?.length?'<details><summary>Other listings for this role</summary>'+j.copies.map(c=>`<p><a class="inline" href="${esc(c.url)}" target="_blank" rel="noreferrer">${esc(c.source)} · ${esc(c.title)} · ${esc(c.place)} ↗</a></p>`).join('')+'</details>':''}
 ${proof(j)}
 <h3>Skills in common</h3>${j.skills.map(w=>`<span class="tag">${esc(w)}</span>`).join('')||'Title match only'}
 <p class="muted">Points reflect role, posting age, seniority, sponsorship signals and keyword overlap. They don’t predict an interview.</p>
 ${j.check?.length?'<p><b>Check your experience with</b> '+esc(j.check.join(', '))+'</p>':''}
 ${j.years?'<p>“'+esc(j.years)+'…”</p>':''}
 <details><summary>Application details</summary><p>${[person.name,person.city,person.title,person.company,person.email,person.phone,person.linkedin,person.github].filter(Boolean).map(esc).join('<br>')}</p></details>
 <details><summary>Read job description</summary><p>${esc(j.body)}</p></details>
 <div class="row"><strong class="grow">Cover letter draft</strong><button id="copy">Copy letter</button></div>
 <textarea id="letter" aria-label="Cover letter draft"></textarea>
 <small>Edits stay in this browser. Review the letter and résumé before submitting. Mark applied only after the employer confirms receipt.</small>`
 const key='letter:'+person.email+':'+selected
 $('letter').value=localStorage.getItem(key)??draft(j)
 if($('prepare'))$('prepare').onclick=async e=>{
  const msg=$('helper')
  e.target.disabled=true
  try{
   await request('/prepare',[selected,$('letter').value])
   msg.textContent=him?'Paste the employer application URL in Review application. Submit only in the tracked window for automatic detection.':'Opening Job Finder Chrome. Close any previous helper windows first. Fill the form, review every answer, then use Approve and submit if available or submit on the employer page.'
  }catch{msg.textContent='Could not start the helper. Use Open application and download the PDF.'}
  finally{e.target.disabled=false}
 }
 $('letter').oninput=e=>localStorage.setItem(key,e.target.value)
 $('copy').onclick=async e=>{await navigator.clipboard.writeText($('letter').value);e.target.textContent='Copied'}
 d.querySelectorAll('[data-move]').forEach(b=>b.onclick=async()=>{
 const id=selected
 await change(id,b.dataset.move)
 })
}
$('tabs').onclick=e=>{if(e.target.dataset.tab){filter='';tab=e.target.dataset.tab;$('list').scrollTop=0;render()}}
$('list').onclick=e=>{const b=e.target.closest('.job');if(b){selected=rows[b.dataset.i][0];render()}}
for(const id of ['query','sort','track','age','source','visa'])$(id).oninput=render
async function load(){
 data=await request('/data')
 const track=$('track').value
 $('track').replaceChildren(new Option('All roles',''))
 for(const role of [...new Set(Object.values(data.jobs).map(j=>j.track).filter(Boolean))].sort())$('track').add(new Option(role,role))
 $('track').value=track
 const current=$('source').value
 $('source').replaceChildren(new Option('All sources',''))
 for(const source of Object.keys(data.counts||{}).sort())$('source').add(new Option(source,source))
 $('source').value=current
 $('error').textContent=data.error
 $('time').textContent=`${data.total-Object.keys(data.failures).length}/${data.total} boards · ${data.time?.replace('T',' ')||'First scan'}`
 $('health').textContent=Object.keys(data.failures).length?'Unavailable feeds — '+Object.keys(data.failures).join(', '):''
 $('scan').disabled=data.busy
 $('scan').textContent=data.busy?'Checking…':'Refresh jobs'
 render()
 if(data.busy)setTimeout(progress,5000)
}
async function progress(){
 if((await request('/progress')).busy)setTimeout(progress,5000)
 else await load()
}
$('scan').onclick=async()=>{$('scan').disabled=true;$('scan').textContent='Checking…';await request('/scan',true);setTimeout(progress,1200)}
startProfile()

let lastDay=localDate()
async function syncTracker(){
 if(!data||document.hidden||document.activeElement?.matches('textarea,input,select')||document.querySelector('input[type=file]:valid')?.files.length||$('Letter')?.files.length)return
 const latest=await request('/tracking')
 if(JSON.stringify(latest)!==JSON.stringify(data.states)||lastDay!==localDate()){
  lastDay=localDate();data.states=latest;render()
 }
}
setInterval(syncTracker,10000)
window.addEventListener('focus',syncTracker)
