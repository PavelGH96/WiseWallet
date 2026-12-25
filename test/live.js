"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const url = "http://wise.test/index.html";
async function run() {
  const executablePath = process.env.WW_CHROME || ["/usr/bin/google-chrome", "/usr/bin/chromium"].find(p => fs.existsSync(p));
  const browser = await chromium.launch({ executablePath });
  try {
    const page = await browser.newPage({ hasTouch:true,viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", r => r.request().url() === url
      ? r.fulfill({ path: path.join(__dirname, "..", "index.html") }) : r.abort());
    await page.addInitScript(() => {
      localStorage.setItem("ww_session_v2", JSON.stringify({ access_token: "test", refresh_token: "test",
        expires_at: Date.now() + 9e8, user_id: "11111111-1111-1111-1111-111111111111", email: "test@example.com" }));
      Object.defineProperty(navigator, "onLine", { get: () => false });
    });
    await require("./assets")(page);
    await page.route("**/js/scan/*",r=>r.fulfill({path:path.join(__dirname,"..","js","scan",path.basename(r.request().url()))}));
    await page.goto(url);
    await page.waitForTimeout(1000);
    page.setDefaultTimeout(12000);
    const shot=async n=>{if(process.env.WW_SHOTS)await page.screenshot({path:process.env.WW_SHOTS+"/"+n+".png"})};
    const click=k=>page.locator('[data-quick="'+k+'"]:visible').first().click();
    await page.evaluate(async data=>{
      nav("dashboard");
      const img=new Image();img.src="data:image/png;base64,"+data;await img.decode();
      const c=document.createElement("canvas");c.width=640;c.height=640;
      const ctx=c.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,640,640);
      window.draw=()=>ctx.drawImage(img,65,65);
      Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async opts=>{
        if(window.denied)throw new DOMException("Test","NotAllowedError");
        window.requested=opts;
        ctx.fillRect(0,0,640,640);
        window.stream=c.captureStream(10);
        const id=setInterval(()=>{
          if(!stream.active){clearInterval(id);return}
          ctx.fillRect(0,0,1,1);
        },100);
        return stream;
      }}});
    },fs.readFileSync(path.join(__dirname,"fixtures/qr.png"),"base64"));
    await click("receipt");await page.click("#wq-start");await page.waitForSelector("#wq-photo:enabled");
    await shot("camera");
    await page.evaluate(()=>draw());
    await page.waitForSelector("#tx-amount");
    assert.equal(await page.inputValue("#tx-date"),"2026-12-08");
    assert.deepEqual(await page.evaluate(()=>[requested.audio,requested.video.facingMode.ideal,stream.active]),[false,"environment",false]);
    await page.evaluate(()=>closeModal());
    await click("receipt");await page.click("#wq-start");await page.waitForSelector("#wq-photo:enabled");
    await page.evaluate(()=>closeModal());await page.waitForFunction(()=>!stream.active);
    await click("receipt");await page.click("#wq-start");await page.waitForSelector("#wq-photo:enabled");
    await page.evaluate(()=>{
      const video=document.querySelector("#wq-camera video");
      const decode=window.jsQR;
      window.jsQR=(...args)=>document.querySelector("#wq-camera").hidden?decode(...args):null;
      draw();
      video.requestVideoFrameCallback(()=>video.requestVideoFrameCallback(()=>document.querySelector("#wq-photo").click()));
    });
    await page.waitForFunction(()=>document.querySelector("#wq-text")?.value.includes("456.72"));
    assert.equal(await page.evaluate(()=>stream.active),false);
    await page.evaluate(()=>closeModal());
    await page.evaluate(()=>window.denied=true);
    await click("receipt");await page.click("#wq-start");await page.waitForFunction(()=>document.querySelector("#wq-state").textContent.includes("закрыт"));
    await page.evaluate(()=>closeModal());
    await click("layout");await shot("editor");
    const handle=n=>page.locator('[data-item="'+n+'"] .wq-grab');
    await handle(0).dragTo(handle(1));
    assert.equal(await page.locator('[data-item="0"]').evaluate(el=>el.style.order),"1");
    await page.click("#wq-apply");
    await page.setViewportSize({width:1440,height:940});
    await click("layout");await shot("editor-desktop");
    const edge=await page.locator('[data-item="0"] .wq-resize').boundingBox();
    await page.mouse.move(edge.x+15,edge.y+18);await page.mouse.down();
    await page.mouse.move(edge.x-edge.width-480,edge.y+18,{steps:10});await page.mouse.up();
    assert.equal(await page.locator('[data-item="0"]').getAttribute("data-width"),"half");
    await page.selectOption('[data-size-index="1"]',"half");await page.click("#wq-apply");
    assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll("#page-dashboard>[data-block]")].map(b=>+b.dataset.block)),[0,1,7,2,3,4,5,6]);
    await shot("desktop");
    await click("layout");await page.click("#wq-reset");await page.click("#wq-cancel");
    assert.equal(await page.locator('[data-block="1"]').getAttribute("data-size"),"half");
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('[data-block="0"]').evaluate(el=>el.style.order),"2");
    await click("layout");
    const touch=await page.context().newCDPSession(page);
    const a=await handle(1).boundingBox(), b=await handle(0).boundingBox();
    for(const [type,pt] of [["touchStart",a],["touchMove",b],["touchEnd",null]]){
      await touch.send("Input.dispatchTouchEvent",{type,touchPoints:pt?[{x:pt.x+20,y:pt.y+20}]:[]});
    }
    await page.waitForFunction(()=>document.querySelector('[data-item="0"]').style.order==="0");
    await page.click("#wq-apply");
    assert.deepEqual(errors,[]);
    console.log("Проверены видеопоток QR, остановка камеры, отказ, перенос, размер, отмена и раздельные настройки");
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
