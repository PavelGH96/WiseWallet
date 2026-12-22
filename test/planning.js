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
    await page.evaluate(()=>{
      const now = todayStr(), ym = now.slice(0,7);
      S.accounts[0].balance0=10000;
      S.transactions=[{id:"sample",date:now,type:"expense",amount:250,accountId:S.accounts[0].id,categoryId:"c_byt",whose:"family",tags:[]}];
      S.recurring=[{id:"rent",amount:900,type:"expense",categoryId:"c_ku",name:"ЖКХ",day:1}];
      S.posted={["rent:"+ym]:300};
      nav("dashboard");
    });
    assert.equal(await page.evaluate(()=>WalletPlan.forecast().events[0].amount),-600);
    const click = k=>page.locator('[data-plan="'+k+'"]:visible').first().click({timeout:3500});
    await click("buy");
    await page.fill("#wf-price","20000");
    assert.match(await page.innerText("#wf-result"),/Не хватит/);
    assert.equal(await page.evaluate(()=>S.transactions.length),1);
    await page.evaluate(()=>closeModal());
    await click("configure");
    await page.fill("#wf-essential","25000");
    await page.fill("#wf-savings","100000");
    await page.uncheck("#wf-buy");
    await click("store");
    assert.match(await page.innerText("#wf-dash"),/4,0 из 6/);
    assert.equal(await page.locator('#wf-dash [data-plan="buy"]').count(),0);
    await page.evaluate(()=>nav("calendar"));
    await click("calendar");
    assert.match(await page.innerText("#modal"),/ЖКХ/);
    await page.evaluate(()=>closeModal());
    await page.evaluate(()=>nav("analytics"));
    assert.match(await page.innerText("#wf-analysis"),/250/);
    await page.evaluate(()=>{
      S.credits=[{id:"l",name:"Тест",status:"active",balance:10000,payment:1000,rate:12,payDay:15}];
      nav("credits");
    });
    await page.getByText("Расходы и кредиты",{exact:true}).first().click({timeout:3000});
    await click("loans");
    await page.fill("#wf-extra","300");
    assert.match(await page.innerText("#wf-strategies"),/Экономия/);
    await page.evaluate(()=>closeModal());
    await page.evaluate(()=>nav("analytics"));
    await click("limits");
    await page.fill("#wf-total","200");
    await page.fill("#wf-person-family","100");
    await click("saveLimits");
    assert.match(await page.innerText("#wf-family"),/Сверх лимита 50/);
    await click("nextFamily");
    assert.doesNotMatch(await page.innerText("#wf-family"),/Сверх лимита/);
    await click("prevFamily");
    assert.match(await page.innerText("#wf-family"),/Сверх лимита 50/);
    assert.deepEqual(await page.evaluate(()=>{
      const ym=todayStr().slice(0,7);
      const make=day=>({id:"pay"+day,type:"income",categoryId:"c_salary",amount:1000,day});
      S.recurring=[make(5),make(20)];
      S.transactions=[{date:ym+"-05",type:"income",categoryId:"c_salary",amount:1000}];
      return S.recurring.map(r=>wwRecurEffectivePosted(r,ym));
    }),[1000,0]);
    const match = await page.evaluate(()=>{
      const now=todayStr().slice(0,7);
      const data=ww22DemoState();
      S=data;
      const index=ledgerIndex(S.transactions,now,ymShift(now,12));
      return flowSeries().every((r,i)=>{
        const ym=ymShift(now,i+1);
        return Math.abs(index.monthEnd(ym,S.accounts)-balance(ym+"-"+ww316DimOf(ym)))<0.005 &&
          Math.abs(r.v-projectedBalanceEnd(ym))<0.005 &&
          JSON.stringify(ww44RemainingFor(ym))===JSON.stringify(ww44RemainingFor(ym,index));
      });
    });
    assert.ok(match);
    const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    const keys = [...html.matchAll(/WW28_ICONS\.([\p{L}\d_]+)/gu)].map(m=>m[1]);
    assert.deepEqual(await page.evaluate(keys=>keys.filter(k=>!WW28_ICONS[k]),keys),[]);
    await page.evaluate(()=>{ nav("dashboard"); renderCoins(); });
    assert.ok(await page.evaluate(()=>{
      const discs = [...document.querySelectorAll(".coin:not(.add) .disc")];
      return discs.length > 5 && discs.every(d=>d.querySelector('svg.wwi[fill="none"][stroke="currentColor"]')) &&
        Object.values(WW28_EMOJI).every(key=>WW28_ICONS[key]?.startsWith("<svg")) &&
        ww28Icon("☕️") === WW28_ICONS.cup && ww28Icon("🎬") === WW28_ICONS.gift &&
        ww28Icon("unknown","Одежда") === WW28_ICONS.shirt &&
        ww28Icon("<b>") === WW28_ICONS.pin && ww28Icon("constructor") === WW28_ICONS.pin;
    }));
    await page.evaluate(()=>{ nav("settings"); addCategory(); });
    await page.fill("#nc-name","Тест иконок");
    await page.click(".ww-picker summary");
    await page.click('.ww-picker [title="Кафе"]');
    await page.click('[onclick="saveNewCategory()"]');
    assert.equal(await page.evaluate(()=>S.categories.find(c=>c.name==="Тест иконок").icon),"☕");
    await page.evaluate(()=>{ renameCategory(S.categories.find(c=>c.name==="Тест иконок").id); });
    await page.click("#ww-dlg-ok");
    await page.click("#ww-dlg summary");
    await page.click('#ww-dlg [title="Одежда"]');
    await page.click("#ww-dlg .btn-primary");
    assert.equal(await page.evaluate(()=>S.categories.find(c=>c.name==="Тест иконок").icon),"👕");
    const result = await page.evaluate(()=>{
      const now=todayStr(), month=now.slice(0,7), next=ymShift(month,1);
      const r={id:"salary",name:"Оклад",type:"income",categoryId:"c_salary",amount:100,day:15,
        planFrom:next,planAmount:300.55,planExtra:"c_side"};
      S.recurring=[r];
      S.transactions=["c_salary","c_side"].map((categoryId,i)=>({id:"pay"+i,type:"income",
        date:next+"-01",accountId:S.accounts[0].id,amount:50,categoryId}));
      const d=WalletPlan.forecast();
      nav("dashboard");
      const expected=d.events.find(e=>e.date===next+"-15").amount;
      S.recurIncomeAmt={["salary:"+next]:0};
      return [wwRecurIncomeAmount(r,month),Math.round(expected*100),wwRecurIncomeAmount(r,next),
        wwRecurIncomeAmount(r,ymShift(next,12)),d.received];
    });
    assert.deepEqual(result,[100,20055,0,300.55,0]);
    assert.match(await page.innerText("#wf-dash"),/Уже получено/);
    await page.clock.setFixedTime(new Date(2026,11,21,12));
    const reminders = await page.evaluate(()=>{
      S.settings.dismissed={}; S.settings.reminderDays=3;
      S.credits=[{id:"loan",name:"Ипотека",status:"active",payDay:23,payment:1000}];
      S.recurring=[]; S.transactions=[]; S.ww30Cr={}; S.skipped={}; S.posted={};
      const read=()=>upcomingReminders(3).map(x=>x.amount);
      const results=[read()];
      S.transactions=[{date:"2026-12-17",type:"expense",categoryId:"c_credit",creditId:"loan",amount:250}];
      S.ww30Cr["loan:2026-12"]={paid:250};
      results.push(read());
      S.transactions[0].amount=1000;
      renderReminders();
      results.push(read(),ww331AllReminders(3).length,document.getElementById("dash-reminders").textContent);
      S.transactions=[]; S.ww30Cr={};
      results.push(read());
      S.skipped["crloan:2026-12"]=true;
      S.recurring=[{id:"e",day:23,type:"expense",amount:500,categoryId:"food"},
        {id:"i",day:23,type:"income",amount:800,categoryId:"pay"}];
      S.posted={"e:2026-12":200,"i:2026-12":800};
      results.push(read());
      S.credits[0].payDay=2;
      S.recurring=[];
      results.push(upcomingReminders(15).map(x=>x.amount));
      S.ww30Cr["loan:2027-01"]={paid:1000};
      results.push(upcomingReminders(15).length);
      return results;
    });
    assert.deepEqual(reminders,[[1000],[750],[],0,"",[1000],[300],[1000],0]);
    const checkMortgage = async (day,amount,expected)=>{
      await page.clock.setFixedTime(new Date(2026,11,day,12));
      const actual=await page.evaluate(amount=>{
        const c={id:"m",name:"Ипотека",status:"active",payDay:23,payment:26942};
        S.credits=[c]; S.ww30Cr={}; S.skipped={}; S.recurring=[];
        S.transactions=amount?[{date:"2026-12-17",type:"expense",creditId:c.id,categoryId:"c_credit",amount}]:[];
        renderReminders();
        const notices=ww331Notifs().filter(n=>n.title===c.name && n.key.endsWith("2026-12"));
        return [document.getElementById("dash-reminders").textContent.includes(c.name),
          isOverdue(c), notices.map(n=>n.amount.replace(/[^0-9,]/g,"")),ww30Data("2026-12").cr[0].paid];
      },amount);
      assert.deepEqual(actual,expected,"Mortgage "+day+" / "+amount);
    };
    for(const day of [21,23,24]) await checkMortgage(day,26942,[false,false,[],true]);
    await checkMortgage(23,0,[true,false,[],false]);
    await checkMortgage(24,10000,[false,true,["16942"],false]);
    await checkMortgage(24,0,[false,true,["26942"],false]);
    await page.clock.setFixedTime(new Date(2026,11,21,12));
    await page.evaluate(()=>{
      S.transactions=["2026-11-30","2026-12-01"].map((date,i)=>({
        id:"family"+i,date,type:"expense",amount:i?250:375,whose:"family",
        categoryId:"c_byt",accountId:S.accounts[0].id,tags:[]
      }));
      S.settings["familyLimits_2026-11"]={total:300};
      S.settings["familyLimits_2026-12"]={total:500};
      nav("analytics");
      ww26SetPeriod({type:"month",anchor:"2026-12"});
    });
    const checkMonth=async (month,amount,limit)=>{
      const heading=await page.innerText("#wf-family .wf-month strong");
      assert.match(heading,month);
      assert.ok((await page.innerText("#ww44-an-btn")).toLowerCase().includes(heading.split(" ")[0].toLowerCase()));
      assert.match(await page.innerText("#wf-family"),amount);
      assert.match(await page.innerText("#wf-family"),limit);
      assert.match(await page.innerText("#wf-analysis"),amount);
    };
    const previous=page.locator('#page-analytics [onclick="ww26ShiftMonth(-1)"]:visible').first();
    await previous.click({timeout:3000});
    await checkMonth(/ноябрь 2026/i,/375/,/Сверх лимита 75/);
    await click("limits");
    assert.equal(await page.inputValue("#wf-total"),"300");
    await page.evaluate(()=>closeModal());
    await click("nextFamily");
    await checkMonth(/декабрь 2026/i,/250/,/Осталось 250/);
    assert.equal(await page.evaluate(()=>periodAnchorYm()),"2026-12");
    await page.setViewportSize({width:1400,height:850});
    await page.evaluate(()=>ww26SetPeriod({type:"month",anchor:"2027-01"}));
    await previous.click({timeout:3000});
    await checkMonth(/декабрь 2026/i,/250/,/Осталось 250/);
    await click("prevFamily");
    await checkMonth(/ноябрь 2026/i,/375/,/Сверх лимита 75/);
    assert.deepEqual(errors,[]);
    console.log("Проверки финансового плана прошли");
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e); process.exitCode=1; });
