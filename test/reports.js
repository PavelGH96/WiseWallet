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
    await page.goto(url);
    await page.waitForTimeout(1000);
    page.setDefaultTimeout(4000);
    await page.clock.setFixedTime(new Date(2026,11,10,12));
    await page.evaluate(()=>{
      localStorage.removeItem(WW2K.snap);
      const accountId=S.accounts[0].id;
      S.categories.push({id:"foodtest",type:"expense",name:"Кафе у дома"});
      S.transactions=[
        {amount:30000,type:"income",categoryId:"c_salary"},
        {amount:1500,whose:"katya",note:"Ужин"},
        {amount:500,whose:"pasha"},
        {amount:100,transfer:"pair"},{amount:100,tags:["корректировка"]},
        {amount:100,date:"2026-12-15"},{amount:500,date:"2026-11-03"},{amount:5000,date:"2026-11-20"}
      ].map((x,i)=>({id:"t"+i,categoryId:"foodtest",type:"expense",accountId,date:"2026-12-02",...x}));
      S.credits=[{id:"l1",name:"Авто",status:"active",balance:10000,payment:1000,rate:12,payDay:12},
        {id:"l2",name:"Карта",status:"active",balance:1000,payment:500,rate:0,payDay:10}];
      S.recurring=[{id:"pay",day:15,name:"Зарплата",type:"income",amount:30000,categoryId:"c_salary"}];
      nav("analytics");ww26SetPeriod({type:"month",anchor:"2026-12"});
    });
    const original=()=>page.evaluate(()=>JSON.stringify([S.transactions,S.credits]));
    const before=await original();
    const click=k=>page.locator('[data-plan="'+k+'"]:visible').first().click();
    const close=()=>page.evaluate(()=>closeModal());
    const body=async()=> (await page.innerText("#modal")).replace(/\s/g,"");
    const shot=async n=>{if(process.env.WW_SHOTS){await page.waitForTimeout(400);await page.screenshot({path:process.env.WW_SHOTS+"/"+n+".png"})}};
    await click("monthly");
    assert.match(await body(),/28000₽/);
    assert.match(await body(),/\+1500₽/);
    await shot("month");
    await page.click('[data-report=members]');
    await page.locator("#rp-body summary:visible").filter({hasText:"Катя"}).first().click();
    assert.match(await body(),/Катя·1500₽·75%/);
    await page.locator("#rp-body summary:visible").filter({hasText:"Кафе у дома"}).first().click();
    assert.match(await body(),/Ужин/);
    await page.click('[data-report=economy]');
    assert.match(await body(),/400₽/);
    await page.uncheck("[data-cost]");
    assert.match(await body(),/Можносэкономить0₽/);
    await page.click("#rp-prev");
    assert.match(await body(),/ноябрь2026/i);
    await close();
    await click("debts");
    await page.fill("#wf-more","1000");
    assert.equal(await page.inputValue("#rp-mode"),"rate");
    assert.match(await body(),/Экономиянапроцентах/);
    await shot("loans");
    await page.locator("#rp-month").press("End");
    assert.match(await page.innerText("#rp-left"),/· 0/);
    await page.selectOption("#rp-mode","small");
    await page.click("#rp-plot",{position:{x:1,y:5}});
    assert.equal(await page.inputValue("#rp-month"),"0");
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:844});
      await close();
      for(const k of ["monthly","members","economy","debts","safety"]){
        await page.evaluate(k=>WalletPlan.actions[k](),k);
        assert.ok(await page.locator("#modal").evaluate(el=>el.scrollWidth<=el.clientWidth+1),k+" "+width);
        await close();
      }
    }
    await page.evaluate(()=>nav("settings"));
    await click("safety");await click("snapshot");
    assert.doesNotMatch(await body(),/Нетпровереннойлокальнойкопии/i);
    const file=async txt=>page.setInputFiles("#rp-file",{name:"check.json",mimeType:"application/json",buffer:Buffer.from(txt)});
    await file('{"settings":{}}');
    await page.locator("#rp-validation").filter({hasText:"не пройдена"}).waitFor();
    await file(await page.evaluate(()=>JSON.stringify(S)));
    await page.locator("#rp-validation").filter({hasText:"Структура проверена"}).waitFor();
    assert.equal(await original(),before);
    assert.deepEqual(errors,[]);
    console.log("Отчёт, члены семьи, экономия, долги, проверка копий и мобильная вёрстка прошли проверку");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
