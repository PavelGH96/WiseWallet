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
    await page.clock.setFixedTime(new Date(2027,0,10,12));
    const result=await page.evaluate(()=>{
      S.accounts.forEach(a=>{a.balance0=0;a.balance0From="2020-01-01"});
      S.accounts[0].balance0=10000;
      S.budgets=[{id:"b",categoryId:"c_byt",limit:5000}];
      S.recurring=[
        {id:"food",day:12,name:"Продукты",type:"expense",amount:4000,categoryId:"c_byt"},
        {id:"income",day:15,name:"Зарплата",type:"income",categoryId:"c_salary",amount:25000,planFrom:"2027-01",planAmount:25000}
      ];
      S.credits=[{id:"loan",status:"active",name:"Кредит",payment:10000,payDay:15,end:"2027-02-15"}];
      S.goals=[{id:"g",name:"Отпуск",saved:10000,target:40000,deadline:"2027-03-31"}];
      S.transactions=[
        {date:"2027-01-04",type:"expense",amount:1500,categoryId:"c_byt"},
        {date:"2027-01-06",type:"expense",amount:100,categoryId:"other"},
        {date:"2027-01-08",type:"expense",amount:1000,categoryId:"c_byt",transfer:"tr"},
        {date:"2027-01-08",type:"income",amount:1000,categoryId:"c_salary",transfer:"tr"},
        {date:"2027-01-15",type:"income",amount:5000,categoryId:"c_salary"}
      ].map((t,i)=>({...t,id:String(i),accountId:S.accounts[0].id}));
      S.skipped={};S.ww30Cr={};S.posted={};S.bankChecks=[];
      nav("dashboard");
      const data=WalletOutlook.compute(30), r=WalletOutlook.report("2027-01");
      return [data.start,data.low,data.cash,data.income,data.gap?.date,r.plan,r.actual,r.extra,
        WalletOutlook.compute(30,80).income,WalletOutlook.compute(30,0).income,
        WalletOutlook.compute(365).days.length,WalletOutlook.targetCost(100,3)];
    });
    assert.deepEqual(result,[840000,-410000,2090000,2500000,"2027-01-15",1500000,160000,10000,2000000,500000,365,34]);
    const original=await page.evaluate(()=>JSON.stringify(S.transactions));
    await page.click('[data-plan="outlook"]:visible');
    const shot=async n=>{if(process.env.WW_SHOTS)await page.screenshot({path:process.env.WW_SHOTS+"/"+n+".png"})};
    if(process.env.WW_SHOTS) await page.waitForTimeout(500);
    await shot("forecast");
    const choose=(group,index)=>page.locator("#wo-"+group+" button").nth(index).click();
    for(const [i,n] of [30,90,180,365].entries()){
      await choose("range",i);
      assert.equal(await page.getAttribute("#wo-slider","max"),String(n-1));
    }
    await choose("range",0);
    await page.click("#wo-low");
    assert.equal(await page.inputValue("#wo-date"),"2027-01-15");
    assert.match(await page.innerText("#wo-events"),/Кредит/);
    await page.fill("#wo-date","2027-01-11");
    assert.equal(await page.inputValue("#wo-slider"),"1");
    await page.click("#wo-chart",{position:{x:50,y:45}});
    assert.notEqual(await page.inputValue("#wo-slider"),"1");
    await choose("compare",0);
    await page.click("#wo-settings summary");await page.fill("#wo-less","50");await page.click("#wo-apply");
    assert.match(await page.innerText("#wo-compare"),/50%/);
    await choose("nav",1);
    await shot("report");
    assert.match(await page.innerText("#wo-page"),/Вне плана/);
    await page.click("#wo-next");assert.equal(await page.inputValue("#wo-month"),"2027-02");
    await choose("nav",2);
    await shot("goals");
    const answer=async()=>Number((await page.innerText("#wo-answer .wo-stat b")).replace(/[^0-9,]/g,"").replace(",","."));
    assert.equal(await answer(),25000);
    await page.fill("#wo-extra","1000,50");assert.equal(await answer(),26000.50);
    await page.uncheck("#wo-goal-0");assert.equal(await answer(),16000.50);
    for(const width of [320,390,1280]){
      await page.setViewportSize({width,height:844});
      for(let i=0;i<3;i++){
        await choose("nav",i);
        assert.ok(await page.locator("#modal").evaluate(m=>m.scrollWidth<=m.clientWidth+1),width+" / "+i);
        if(width===1280 && i===0) await shot("wide");
      }
    }
    assert.equal(await page.evaluate(()=>JSON.stringify(S.transactions)),original);
    assert.deepEqual(errors,[]);
    console.log("Прогноз, сценарии, выбор даты, план и факт, цели и адаптивность проверены");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
