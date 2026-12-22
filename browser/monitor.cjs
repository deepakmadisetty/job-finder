// Observe only the selected job page. Keep document contents in memory until confirmation.
const success=/^(?:thank you for (?:your application|applying)|thanks for applying|application (?:successfully )?(?:submitted|received|complete)|your application (?:has been |was )?(?:successfully )?(?:submitted|received|sent)|we(?:'ve| have) received your application|you(?:'ve| have) (?:successfully )?applied)(?:[.! ,]|$)/im
async function watch(context,packet,report){
 let target=null, started=0, saved=false, saving=false,attempted=false
 const files={}
 await context.exposeBinding('jobFinderAction',({frame},kind)=>{
  if(frame!==target||saved)return
  if(kind==='submitted'){started=Date.now();attempted=true}
 })
 await context.addInitScript(()=>{
  window.addEventListener('click',event=>{
   if(!event.isTrusted)return
   const b=event.target.closest('button,input[type=submit],[role=button]')
   if(b&&/^(submit( my| your)?( application)?|send application|apply now|apply)$/i.test((b.innerText||b.value||'').trim()))
    window.jobFinderAction('submitted')
  },true)
  window.addEventListener('submit',e=>{if(e.isTrusted)window.jobFinderAction('submitted')},true)
 })
 async function tick(){
  const f=target
  if(!f||saved||saving||f.isDetached())return
  saving=true
  try{
   if(started&&Date.now()-started<120000){
    const body=await f.locator('body').innerText({timeout:1500})
    if(success.test(body)&&!await f.getByRole('button',{name:/^submit( application)?$/i}).first().isVisible()){
     await report(files)
     saved=true
     return
    }
   }
   const docs=await f.evaluate(async()=>{
    const result={}
    for(const el of document.querySelectorAll('input[type=file],textarea')){
     const label=(el.labels?.[0]?.innerText||el.getAttribute('aria-label')||el.name||el.id||'').trim()
     const role=/cover[ _-]?letter/i.test(label)?'Letter':/r[eé]sum[eé]|\bcv\b/i.test(label)?'Resume':null
     if(!role)continue
     if(el.type==='textarea'){
      if(role==='Letter'&&el.value)result.Letter={text:el.value}
      continue
     }
     const file=el.files[0]
     if(!file)continue
     const ext=file.name.split('.').pop().toLowerCase()
     if(!['pdf','txt','docx','doc'].includes(ext)||file.size>8000000)continue
     const bytes=await new Promise((resolve,reject)=>{
      const r=new FileReader()
      r.onload=()=>resolve(r.result.split(',')[1])
      r.onerror=reject
      r.readAsDataURL(file)
     })
     result[role]={ext,bytes}
    }
    return result
   })
   if(docs.Letter?.text)docs.Letter={ext:'txt',bytes:Buffer.from(docs.Letter.text).toString('base64')}
   Object.assign(files,docs)
  }catch{}finally{saving=false}
 }
 const timer=setInterval(tick,1200)
 timer.unref()
 context.on('close',()=>clearInterval(timer))
 return {attempted:()=>attempted,select(f){if(target!==f){target=f;started=0}},filled(done){
  if(done.includes('Résumé'))files.Resume={ext:'pdf',bytes:packet.pdf}
  if(done.includes('cover letter'))files.Letter={ext:'txt',bytes:Buffer.from(packet.letter).toString('base64')}
 },tick}
}
module.exports={watch,success}
