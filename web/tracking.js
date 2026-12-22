const stages=['Applied','Interview','Offer','Rejected']
function localDate(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function dueDate(r){
 const d=new Date(r.date+'T12:00:00')
 d.setDate(d.getDate()+7)
 return localDate(d)
}
function due(r){return r.state==='Applied'&&!r.followed&&dueDate(r)<=localDate()}
function activity(){
 const counts={}, totals={}
 let pending=0
 for(const r of Object.values(data.states)){
  if(!stages.includes(r.state))continue
  counts[r.date]=(counts[r.date]||0)+1
  totals[r.state]=(totals[r.state]||0)+1
  if(due(r))pending++
 }
 const days=Object.keys(counts).sort().reverse()
 $('activity').innerHTML=`<div class="row"><strong>${counts[localDate()]||0} applied today</strong>
 <button data-filter="due" class="${pending?'warn':''}">${pending} follow-ups due</button>
 ${stages.slice(1).map(s=>`<button data-filter="${s}">${totals[s]||0} ${s==='Rejected'?'rejection':s.toLowerCase()}${totals[s]===1?'':'s'}</button>`).join('')}
 <select aria-label="Application history by day" id="day"><option value="">Daily history</option>${days.map(d=>`<option value="${d}">${d} · ${counts[d]} applied</option>`).join('')}</select>
 ${filter?`<button data-filter="">Clear ${esc(filter)} ×</button>`:''}</div>`
 $('day').onchange=e=>filterBy(e.target.value)
 $('activity').querySelectorAll('button').forEach(b=>b.onclick=()=>filterBy(b.dataset.filter))
}
let filter=''
function filterBy(v){
 filter=v;tab='Applied'
 for(const id of ['source','query','age','track'])$(id).value=''
 $('list').scrollTop=0
 render()
}
function fits(id){
 const r=data.states[id]
 return tab==='Applied'?r&&stages.includes(r.state)&&(!filter||(filter==='due'?due(r):r.state===filter||r.date===filter)):state(id)===tab
}
function links(docs){
 return Object.entries(docs||{}).map(([k,v])=>`<a class="inline" target="_blank" href="/archive/${encodeURIComponent(v)}">${k==='Resume'?'Résumé':'Cover letter'} · ${esc(v.split('.').pop())}</a>`).join(' &nbsp; ')
}
function record(r){
 if(!r||!stages.includes(r.state))return ''
 return `<div class="proof"><strong>${r.state==='Applied'?'':r.state+' · '}Applied ${r.date}</strong>
 <p>${links(r.docs)||'No submitted documents archived.'}</p>
 ${r.state==='Applied'&&!r.followed?`<p class="${due(r)?'warn':''}">Follow up ${dueDate(r)} <button data-move="Followed up">Mark followed up</button></p>`:''}
 <div class="row">${stages.filter(s=>s!==r.state).map(s=>`<button data-move="${s}">${s}</button>`).join('')}</div>
 <details><summary>History and documents</summary>
 ${(r.events||[]).map(e=>`<p>${esc(e.at.replace('T',' ').slice(0,19))} · ${esc(e.action)}${e.automatic?' (detected)':''} ${links(e.docs)}</p>`).join('')}
 <button data-move="Undo application">Undo application</button></details></div>`
}
function filesPanel(){
 return `<details><summary>Archive files used · PDF, Word or text</summary>
 <small>Choose the actual files used, up to 8 MB each. Save with Mark applied or Add files.</small>
 <label>Résumé <input id="Resume" type="file" accept=".pdf,.doc,.docx,.txt"></label>
 <label>Cover letter <input id="Letter" type="file" accept=".pdf,.doc,.docx,.txt"></label>
 ${stages.includes(state(selected))?'<button data-move="Documents">Add files</button>':''}</details>`
}
async function change(id,action){
 if(action==='Undo application'&&!confirm('Remove this application from daily totals and restore the job to Inbox?'))return
 const files={}
 if(['Applied','Documents'].includes(action)){
  for(const role of ['Resume','Letter']){
   const file=$(role)?.files[0]
   if(!file)continue
   if(file.size>8000000)throw Error('Choose a file no larger than 8 MB.')
   const bytes=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.split(',')[1])
    reader.onerror=reject
    reader.readAsDataURL(file)
   })
   files[role]={ext:file.name.split('.').pop().toLowerCase(),bytes}
  }
  if(action==='Documents'&&!Object.keys(files).length)throw Error('Choose at least one document first.')
 }
 data.states[id]=await request('/state',[id,action,files])
 render()
}
