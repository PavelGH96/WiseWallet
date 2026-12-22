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
    const click=key=>page.click('[data-wr="'+key+'"]');
    await page.evaluate(()=>{
      S.accounts[0].balance0=10000;
      S.transactions=[]; S.credits=[]; S.recurring=[];
      nav("ops");
    });
    await page.getByRole('button',{name:"Сверка",exact:true}).first().click();
    await page.fill("#wr-bank-0","9 876,55");
    await click("log0");
    assert.equal(await page.evaluate(()=>balance()),10000);
    await page.fill("#wr-bank-0","9876,55");
    await click("fix0"); await page.click("#ww-dlg-ok");
    assert.deepEqual(await page.evaluate(()=>[balance(),accBalance(S.accounts[0].id),S.transactions.length, S.bankChecks.length]),[9876.55,9876.55,0,2]);
    await page.locator('.wr details summary').first().click();
    await click("undo0"); await page.click("#ww-dlg-ok");
    assert.equal(await page.evaluate(()=>balance()),10000);
    await page.evaluate(()=>{
      closeModal();
      const tx=(i,type)=>({id:"row"+i,accountId:S.accounts[i].id,type,date:todayStr(),amount:300,note:"Перевод по СБП",categoryId:type==="expense"?"c_byt":"c_salary",tags:["импорт"]});
      S.transactions=[tx(0,"expense"),tx(1,"income")];
      for(const row of S.transactions) wwRecordImport([row],"card.csv");
      save(); WalletReview.queue();
    });
    await click("pair0"); await page.click("#ww-dlg-ok");
    assert.deepEqual(await page.evaluate(()=>[S.transactions.length,monthTx(todayStr().slice(0,7)).length,balance()]),[2,0,10000]);
    await page.locator(".wr details summary").first().click();
    await click("unpair0");await page.click("#ww-dlg-ok");
    assert.deepEqual(await page.evaluate(()=>[S.transactions.filter(t=>t.transfer).length,WalletReview.issues().filter(i=>i.pair).length]),[0,0]);
    await page.evaluate(()=>{delete S.transactions[0].notPairs; WalletReview.queue()});
    await click("pair0");await page.click("#ww-dlg-ok");
    await page.evaluate(async()=>{
      const act=wwCancelImport(S.importBatches[0].id);document.getElementById("ww-dlg-ok").click();await act;
    });
    assert.deepEqual(await page.evaluate(()=>[S.transactions.length,!!S.transactions[0].transfer,S.transactions[0].categoryId]),[1,false,"c_salary"]);
    const matches=await page.evaluate(()=>{
      closeModal();S.transactions=[];
      S.credits=[{id:"loan",name:"Ипотека",payment:700,payDay:23,status:"active"}];
      S.recurring=[{id:"net",type:"expense",name:"Связь",categoryId:"c_byt",day:7,amount:140}];
      const data=[["Дата","Описание","Сумма"],[todayStr(),"Ипотека","-700"],[todayStr(),"Связь","-140"],[todayStr(),"Мой магазин","-75"]];
      ww23FromRows(data);ww23CsvReview();
      ww23RevWhoseAll("me");ww23RevCat(2,"c_byt");
      ww23ReviewImport();
      const d=ww30Data(todayStr().slice(0,7));
      return [S.transactions.length,S.transactions[0]?.creditId,d.cr[0].paid,d.exp[0].paid,WalletReview.rule(" МОЙ  магазин!","expense")?.categoryId,!!WalletReview.rule("Мой магазин","income")];
    });
    assert.deepEqual(matches,[3,"loan",true,true,"c_byt",false]);
    await page.evaluate(()=>{
      S.transactions=[{id:"unmatched",accountId:S.accounts[0].id,type:"expense",amount:700,date:todayStr(),categoryId:"c_byt",note:"Списание",tags:["импорт"],needsReview:true}];
      WalletReview.queue();
    });
    await click("link0");
    assert.equal(await page.evaluate(()=>S.transactions[0].creditId),"loan");
    await page.evaluate(()=>{
      closeModal();
      ww23FromRows([["Дата","Описание","Сумма"],[todayStr(),"Незнакомый магазин","-123.45"]]);
      ww23CsvReview();ww23RevWhoseAll("me");ww23RevCat(0,"__review__");ww23ReviewImport();
      WalletReview.queue();
    });
    await page.selectOption("#wr-category-0",{label:await page.evaluate(()=>cat("c_byt").name)});
    await click("approve0");
    assert.equal(await page.evaluate(()=>ww23GuessCat("незнакомый магазин","expense")),"c_byt");
    await page.evaluate(()=>{
      const previous=S.transactions.at(-1);
      S.transactions.push({...previous,id:"duplicate",reviewed:false});
      WalletReview.queue();
    });
    await click("delete0");await page.click("#ww-dlg-ok");
    assert.equal(await page.evaluate(()=>S.transactions.length),2);
    await page.evaluate(()=>WalletReview.reconcile());
    await page.setViewportSize({width:320,height:760});
    assert.equal(await page.locator(".wr").evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
    assert.deepEqual(errors,[]);
    console.log("Сверка, отмена, переводы между выписками, правила и плановые платежи прошли проверку");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
