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
    const fixture=await page.evaluate(()=>{
      const a=S.accounts[0];
      S.accounts.forEach(x=>{x.balance0=0;x.balance0From="2020-01-01"});
      a.balance0=10000;
      S.settings.planning={reserve:500,savings:10000,essential:5000};
      S.recurring=[
        {id:"salary",day:15,name:"Зарплата",type:"income",categoryId:"c_salary",amount:30000,planFrom:"2026-12",planAmount:30000},
        {id:"side",day:8,name:"Подработка",type:"income",categoryId:"c_side",amount:5000,planFrom:"2026-12",planAmount:5000}
      ];
      S.credits=[{name:"Тест",id:"loan",balance:24000,payment:500,payDay:12,rate:0,status:"active"}];
      S.posted={};S.skipped={};S.bankChecks=[];S.ww30Cr={};S.recurIncomeAmt={};
      S.transactions=[100,110,120].map((amount,i)=>({id:String(i),type:"expense",accountId:a.id,categoryId:"c_byt",date:"2026-"+(i+10)+"-02",amount,note:"Кино-клуб"}));
      save();
      nav("dashboard");
      const A=WalletAdvisor;
      const pat=A.patterns()[0];
      const plan=WalletPlan.forecast(30);
      const lost=A.scenario(plan,"salary","lost",0,2000,plan.today,0);
      const base=A.scenario(plan,"","base",0,0,plan.today,0);
      return [pat.delta,pat.expected,A.accumulate(10000,100,0,60),base.closing-lost.closing,
        A.required(S.credits,24).months,A.required(S.credits,24).schedule[0].paid,A.compare(S.credits[0],100000,0,12).diff];
    });
    assert.deepEqual(fixture,[2000,"2027-01-02",16000,3200000,24,100000,0]);
    const original=()=>page.evaluate(()=>JSON.stringify([S.accounts,S.transactions,S.credits,S.recurring]));
    const before=await original();
    const click=k=>page.locator('[data-plan="'+k+'"]:visible').last().click();
    const body=async()=> (await page.innerText("#modal")).replace(/\s/g,"");
    const close=()=>page.evaluate(()=>closeModal());
    const shot=async n=>{if(process.env.WW_SHOTS){await page.waitForTimeout(400);await page.screenshot({path:process.env.WW_SHOTS+"/"+n+".png"})}};
    await click("advisor");await shot("tips");
    assert.match(await body(),/задержку/);
    assert.doesNotMatch(await body(),/08\.11\.2026/);
    await click("paydates");await shot("income");
    await page.fill("#wa-when-0","2026-12-17");
    await page.click('[data-move="0"]');
    assert.equal(await page.evaluate(()=>WalletPlan.forecast().events.find(e=>e.source==="side").date),"2026-12-17");
    await page.fill("#wa-when-0","2027-01-04");
    await page.click('[data-move="0"]');
    assert.match(await body(),/январь2027/i);
    assert.deepEqual(await page.evaluate(()=>WalletPlan.forecast(40).events.filter(e=>e.source==="salary").map(e=>e.date)),["2027-01-04","2027-01-15"]);
    await close();
    await click("simulate");
    await page.selectOption("#wa-source","side");await page.selectOption("#wa-mode","lost");
    await page.fill("#wf-cost","200000");
    assert.match(await body(),/Перваянехватка/);
    await shot("simulation");await click("deadline");
    await page.fill("#wf-living","10000");
    assert.match(await body(),/11000₽/);
    await close();
    for(const k of ["advisor","paydates","patterns","wealth","compound","reserveTest","simulate","compareRate","deadline"]){
      await page.evaluate(k=>WalletPlan.actions[k](),k);
      if(k==="wealth"){
        await page.fill("#wf-property","100000");
        assert.match(await body(),/85670₽/);
      }
      if(k==="reserveTest") assert.match(await body(),/2мес\./);
      if(k==="compareRate"){
        await page.fill("#wf-lump","1000");await page.fill("#wf-deposit","12");
        assert.match(await body(),/Выгоднеевклад/);
      }
      for(const width of [320,1280]){
        await page.setViewportSize({width,height:844});
        assert.ok(await page.locator("#modal").evaluate(el=>el.scrollWidth<=el.clientWidth+1),k+" "+width);
      }
      await close();
    }
    assert.equal(await original(),before);
    await page.evaluate(()=>{
      S.recurring.push({type:"expense",categoryId:"c_byt",id:"home",name:"Дом",day:1,amount:110});
      WalletPlan.actions.patterns();
    });
    assert.match(await body(),/100₽→110₽/);
    assert.deepEqual(await page.evaluate(()=>{
      S.settings["expectedDate_salary_2026-12"].covered=1000000;
      S.transactions.push({type:"income",categoryId:"c_salary",date:"2027-01-04",amount:20000});
      return WalletAdvisor.calendar("2027-01","2027-01").filter(r=>r.id==="salary").map(r=>r.remaining);
    }),[0,3000000]);
    assert.deepEqual(errors,[]);
    console.log("Помощник, перенос дат, подписки, капитал, накопления, подушка и сценарии проверены");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
