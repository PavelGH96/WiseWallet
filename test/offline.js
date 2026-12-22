"use strict";
// Реальный service worker на loopback. Никаких запросов к рабочей базе.
const { chromium } = require("playwright");
const http = require("node:http");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
async function run(){
  let newer=false;
  const server=http.createServer((req,res)=>{
    const file=path.basename(req.url.split("?")[0])||"index.html";
    const type=path.extname(file).slice(1);
    const mime={html:"text/html",js:"text/javascript",css:"text/css",png:"image/png",json:"application/json"}[type];
    const asset=path.join(__dirname,"..",req.url.startsWith("/js/pdf/")?"js/pdf":req.url.startsWith("/js/")?"js":"",file);
    if (!mime || !fs.existsSync(asset)) {res.writeHead(404).end();return;}
    let body=fs.readFileSync(asset);
    if(newer && ["sw.js","index.html"].includes(file)){
      body=body.toString().replaceAll(require("../package.json").version.replace(/\.0$/,""),"99.99");
    }
    res.writeHead(200,{"Content-Type":mime,"Content-Security-Policy":"default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self'"}).end(body);
  });
  const executablePath=process.env.WW_CHROME || ["/usr/bin/google-chrome","/usr/bin/chromium"].find(x=>fs.existsSync(x));
  const browser=await chromium.launch({executablePath});
  try {
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const page=await browser.newPage({viewport:{width:375,height:812}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.addInitScript(()=>{
      localStorage.setItem("ww_session_v2",JSON.stringify({access_token:"test",refresh_token:"test",user_id:"test",expires_at:Date.now()+9e8}));
      Object.defineProperty(navigator,"onLine",{get:()=>!!window.testOnline});
    });
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:8000});
    await page.evaluate(()=>{nav("settings");window.testOnline=true;localStorage.setItem("update-test","kept")});
    page.setDefaultTimeout(5000);
    await page.click("#ww-check-update");
    await page.waitForFunction(()=>document.querySelector("#ww-update-status").textContent.includes("последняя"));
    newer=true;
    await page.click("#ww-check-update");
    await page.waitForFunction(()=>document.querySelector("#ww-check-update").textContent.includes("99.99"));
    await page.click("#ww-check-update");
    await page.click("#ww-dlg-cancel");
    assert.ok(!page.url().includes("99.99"));
    await page.click("#ww-check-update");
    await page.click("#ww-dlg-ok");
    await page.waitForURL("**/?v=99.99");
    assert.equal(await page.evaluate(()=>WW_VERSION),"99.99");
    assert.equal(await page.evaluate(()=>localStorage.getItem("update-test")),"kept");
    await page.evaluate(async()=>{await (await navigator.serviceWorker.ready).update()});
    for(let i=0;i<60;i++){ if(await page.evaluate(async()=>navigator.serviceWorker.controller?.state==="activated" && (await caches.keys()).join(",")==="wisewallet-v99.99")) break; await page.waitForTimeout(100); }
    assert.deepEqual(await page.evaluate(()=>caches.keys()),["wisewallet-v99.99"]);
    await page.context().setOffline(true);
    await page.reload();
    assert.equal(await page.evaluate(()=>WW_VERSION),"99.99");
    await page.evaluate(()=>nav("dashboard"));
    await page.locator("#wf-dash [data-plan=buy]").click({timeout:3000});
    await page.fill("#wf-price","1");
    assert.match(await page.innerText("#wf-result"),/После покупки/);
    const sample=await browser.newPage();
    await sample.setContent('<meta charset="utf-8"><p>За период 01.10.2020 — 02.10.2020</p><p>01.10.20 18:02 02.10.20 Кафе −1 000,55 ₽ −1 000,55 ₽</p><p>02.10.20 19:02 Вклад +500,00 ₽</p>');
    const bytes=await sample.pdf();
    await sample.close();
    await page.evaluate(()=>{closeModal();WalletStatements.open()});
    const chooser=page.waitForEvent("filechooser");
    await page.click("#ws-upload");
    await (await chooser).setFiles({name:"sample.pdf",mimeType:"application/pdf",buffer:bytes});
    await page.waitForSelector("#csv-acc",{timeout:8000});
    assert.deepEqual(await page.evaluate(()=>[ww23Csv.bank,ww23Csv.period?.from,ww23CsvParseAll().out.map(x=>[x.type,x.amount])]),
      ["Т-Банк","2020-10-01",[["expense",1000.55],["income",500]]]);
    assert.deepEqual(errors,[]);
    console.log("Повторная загрузка и проверка покупки без сети прошли");
  } finally {server.close();await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
