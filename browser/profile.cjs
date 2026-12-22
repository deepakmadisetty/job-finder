const {chromium}=require('playwright')
const path=require('node:path')
const os=require('node:os')
const fs=require('node:fs')

function profileDir(){
 const base=process.platform==='win32'
  ? process.env.LOCALAPPDATA || path.join(os.homedir(),'AppData','Local')
  : path.join(os.homedir(),'Library','Application Support')
 return path.join(base,'Job Finder','Chrome')
}

async function openProfile(dir=profileDir(),headless=false){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const context=await chromium.launchPersistentContext(dir,{
  channel:'chrome',headless,viewport:null,
  ignoreDefaultArgs:['--use-mock-keychain','--password-store=basic']
 })
 return context
}
module.exports={openProfile,profileDir}
