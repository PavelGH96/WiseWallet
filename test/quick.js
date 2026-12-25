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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
    page.setDefaultTimeout(5000);
    const shot=async n=>{if(process.env.WW_SHOTS) await page.screenshot({path:process.env.WW_SHOTS+"/"+n+".png"})};
    const click=k=>page.locator('[data-quick="'+k+'"]:visible').first().click();
    const close=()=>page.evaluate(()=>closeModal());
    await page.evaluate(()=>{
      if(S.accounts.length<2) S.accounts.push({id:"test2",name:"Тест",balance0:0});
      const [a,b]=S.accounts;
      S.transactions=[
        {id:"x",date:"2026-10-12",type:"expense",amount:510,accountId:a.id,note:"СБП себе"},
        {id:"y",date:"2026-10-13",type:"income",amount:510,accountId:b.id,note:"Пополнение"},
        {id:"z",date:"2026-10-13",type:"expense",amount:820,accountId:a.id,note:"Кафе",categoryId:S.categories.find(c=>c.type==="expense"&&c.id!=="c_credit"&&c.id!=="c_tr_out").id}
      ];
      S.settings["remindDays_"+a.id]=7;
      nav("dashboard");
    });
    await shot("main");await click("mask");await page.evaluate(()=>document.fonts.ready);await shot("mask");
    assert.ok(await page.evaluate(()=>document.fonts.check("16px WWMask","123")&&document.documentElement.classList.contains("ww-mask")));
    await click("mask");await click("receipt");
    await page.setInputFiles("#wq-file",path.join(__dirname,"fixtures","qr.png"));
    await page.waitForFunction(()=>!document.querySelector("#wq-next").disabled);
    assert.match(await page.inputValue("#wq-text"),/456.72/);
    await page.click("#wq-next");
    assert.equal(await page.inputValue("#tx-date"),"2026-12-08");
    await close();
    await click("receipt");
    const png=await page.evaluate(()=>{
      const c=document.createElement("canvas");c.width=850;c.height=460;
      const ctx=c.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,850,460);
      ctx.font="46px sans-serif";ctx.fillStyle="black";
      ["КАССОВЫЙ ЧЕК","08.12.2026","МОЛОКО   125,50","ИТОГО     125,50"].forEach((t,i)=>ctx.fillText(t,40,90+i*90));
      return c.toDataURL().split(",")[1];
    });
    await page.setInputFiles("#wq-file",{name:"photo.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
    await page.waitForFunction(()=>!document.querySelector("#wq-next").disabled,null,{timeout:35000});
    const result=await page.inputValue("#wq-text");
    assert.equal(await page.evaluate(t=>WalletQuick.receipt(t)?.amount,result),125.5,result);
    await close();await click("voice");
    await page.fill("#wq-phrase","Доход подработка пять тысяч");
    await page.click("#wq-next");
    assert.equal(await page.evaluate(()=>txType),"income");
    assert.equal((await page.inputValue("#tx-amount")).replace(/\s/g,""),"5000");
    await close();await click("frequent");await page.click("[data-template]");
    assert.equal(await page.inputValue("#tx-note"),"Кафе");
    await close();await click("layout");await shot("layout");
    await page.selectOption("[data-size-index='0']","half");
    await page.locator('[data-item="0"] .wq-grab').dragTo(page.locator('[data-item="1"] .wq-grab'));await page.check("#wq-simple");
    await page.click("#wq-apply");
    assert.equal(await page.locator("#ww43-card").isVisible(),false);
    assert.equal(await page.locator('[data-block="0"]').evaluate(el=>el.style.order),"2");
    await page.evaluate(()=>ww331OpenNotifs());
    assert.match(await page.innerText("#modal"),/Загрузи выписку/);
    assert.match(await page.innerText("#modal"),/Переводы между счетами/);
    await click("remind");await page.selectOption("#wq-days-0","0");await page.click("#wq-save");
    assert.doesNotMatch(await page.innerText("#modal"),/Загрузи выписку/);
    assert.equal(await page.evaluate(()=>S.transactions.length),3);
    assert.deepEqual(errors,[]);
    console.log("Проверены QR, OCR, фраза, шаблоны, вид, приватность, переводы и напоминания");
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
