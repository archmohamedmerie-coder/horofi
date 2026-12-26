// node shot.cjs [scale] : يرسم logo.svg إلى new.png بالمقاس الأصلي مضروباً
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const k=+(process.argv[2]||2),out=process.argv[3]||'new.png';const b=await chromium.launch();const p=await b.newPage({viewport:{width:1024,height:1041},deviceScaleFactor:k});
await p.setContent('<body style="margin:0">'+fs.readFileSync(path.join(__dirname,'logo.svg'),'utf8').replace('<svg ','<svg width=1024 height=1041 '));await p.screenshot({path:out});await b.close()})()
