"use strict";
// Реальный service worker на loopback. Никаких запросов к рабочей базе.
const { chromium } = require("playwright");
const http = require("node:http");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
async function run(){
  const server=http.createServer((req,res)=>{
    const file=path.basename(req.url.split("?")[0])||"index.html";
    const type=path.extname(file).slice(1);
    const mime={html:"text/html",js:"text/javascript",css:"text/css",png:"image/png",json:"application/json"}[type];
    const asset=path.join(__dirname,"..",req.url.startsWith("/js/")?"js":"",file);
    if (!mime || !fs.existsSync(asset)) {res.writeHead(404).end();return;}
    res.writeHead(200,{"Content-Type":mime,"Content-Security-Policy":"default-src 'self' 'unsafe-inline' data: blob:; connect-src 'self'"}).end(fs.readFileSync(asset));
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
      Object.defineProperty(navigator,"onLine",{get:()=>false});
    });
    await page.goto("http://127.0.0.1:"+server.address().port+"/");
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:8000});
    await page.context().setOffline(true);
    await page.reload();
    await page.evaluate(()=>nav("dashboard"));
    await page.locator("#wf-dash [data-plan=buy]").click({timeout:3000});
    await page.fill("#wf-price","1");
    assert.match(await page.innerText("#wf-result"),/После покупки/);
    assert.deepEqual(errors,[]);
    console.log("Повторная загрузка и проверка покупки без сети прошли");
  } finally {server.close();await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
