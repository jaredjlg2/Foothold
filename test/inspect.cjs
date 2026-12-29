const {chromium}=require(process.env.PW||'playwright');
const path=require('path'), fs=require('fs'),url=require('url');
(async()=>{
 const app=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const page=await app.newPage({viewport:{width:1280,height:720}});page.on('pageerror',e=>console.log(e.stack));page.on('console',e=>{if(e.type()!=='warning'||e.text().includes('THREE'))console.log(e.type(),e.text().slice(0,1600))});
 const wait=t=>page.waitForTimeout(t),shot=async name=>page.screenshot({path:'test/'+name+'.jpg',quality:90,timeout:12000});
  await page.goto(url.pathToFileURL(path.resolve('Foothold.html')).href);await page.waitForSelector('#deploy:enabled');await wait(350);await shot('title');
  await page.locator('#deploy').click({timeout:9000});await wait(900);await shot('map');await page.keyboard.press('Tab');await wait(800);await shot('field')
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
