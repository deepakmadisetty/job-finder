// Keep approval bound to one document and one final control. Never retry a click.
function approvals(monitor,alreadyApplied){
 let pending=null,used=false
 function clear(){pending=null}
 async function arm(frame,url){
  clear()
  if(used||monitor.attempted()||frame.url()!==url)return false
  const buttons=frame.getByRole('button',{name:/^(submit( my| your)? application|send application)$/i})
  if(await buttons.count()!==1)return false
  const button=await buttons.elementHandle({timeout:1500})
  if(!button||!await button.isVisible())return false
  const action=await button.evaluate(b=>{
   const form=b.form||b.closest('form')
   if(!form||document.forms.length!==1)return null
   return b.getAttribute('formaction')?b.formAction:form.action
  })
  const parent=frame.page().url()
  if(!action||new URL(action).origin!==new URL(url).origin||!parent.startsWith('https://'))return false
  pending={frame,url,button,buttons,parent,action}
  return true
 }
 async function submit(){
  const item=pending
  clear()
  if(!item||used||monitor.attempted())return 'No active approval. Check the employer page.'
  const {frame,url,button,buttons,parent}=item
  if(await alreadyApplied())return 'Already recorded as applied. No click sent.'
  await monitor.tick()
  const valid=await button.evaluate((b,expected)=>{
   const form=b.form||b.closest('form')
   if(!form||!b.isConnected||!form.matches(':valid'))return false
   const action=new URL(b.getAttribute('formaction')||form.action||location.href,location.href)
   return document.forms.length===1 && action.href===expected && action.origin===location.origin && !!form.querySelector('input:not([type=hidden]),textarea,select')
  },item.action)
  if(!valid||!await button.isEnabled()||!await button.isVisible()||
     await buttons.count()!==1||!await buttons.evaluate((b,original)=>b===original,button)||
     frame.url()!==url||frame.page().url()!==parent||monitor.attempted()||used)
   return 'Form changed or incomplete. Check the employer page and submit manually.'
  used=true
  await frame.page().bringToFront()
  await button.click({timeout:3000,noWaitAfter:true})
  return 'Clicked once. Check the employer page for confirmation or validation errors. No automatic retry.'
 }
 return {arm,clear,submit}
}
module.exports={approvals}
