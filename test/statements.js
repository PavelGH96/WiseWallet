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
      S.accounts.forEach(a=>{a.balance0=0;a.balance0From="2020-01-01"});
      S.accounts[0].balance0=10000;
      S.transactions=[];S.credits=[];S.bankChecks=[];S.importBatches=[];
      S.recurring=[{id:"rent",type:"expense",name:"Тест аренда",categoryId:"c_byt",day:15,amount:3000}];
      S.posted={"rent:2026-12":1000};
      nav("dashboard");
    });
    await page.click('[data-plan="free"]');
    assert.match(await page.innerText("#modal"),/Тест аренда/);
    assert.match((await page.innerText("#modal")).replace(/\s/g,""),/8000₽/);
    await page.click('#modal [data-plan="statements"]');
    assert.match(await page.innerText("#modal"),/01.12.2026 — 10.12.2026/);
    await page.getByText("Отметить сверенный период вручную").click();
    await page.fill("#ws-mark-to","2026-12-03");
    await page.click("#ws-mark");
    assert.match(await page.innerText("#modal"),/04.12.2026 — 10.12.2026/);
    assert.ok(await page.locator("#modal").evaluate(m=>m.scrollWidth<=m.clientWidth+1));
    const actual=await page.evaluate(()=>{
      closeModal();
      const periods=[{from:"2026-12-03",to:"2026-12-05"},{from:"2026-12-04",to:"2026-12-08"}];
      const gaps=WalletStatements.gaps(periods,"2026-12-01","2026-12-10");
      ww23FromRows([["Дата","Описание","Сумма"],["04.12.2026","Кофейня RRN 111111","-90"],["05.12.2026","Кофейня RRN 222222","-200"]],"test.csv");
      document.getElementById("ws-begin").value="2026-12-04";
      document.getElementById("ws-end").value="2026-12-08";
      ww23CsvReview();ww23RevWhoseAll("me");ww23RevCat(0,"c_byt");
      const peer=ww23Review.items[1].categoryId;
      ww23ReviewImport();
      const status=()=>WalletStatements.history(S.accounts[0].id).periods.length;
      const before=status();
      S.importBatches[0].cancelledAt=Date.now();
      const undo=WalletReview.correct(S.transactions[0],{...S.transactions[0],categoryId:"c_ku"});
      const changed=ww23GuessCat("Кофейня RRN 333333","expense");
      undo();
      return [gaps,peer,before,status(),changed,ww23GuessCat("Кофейня RRN 333333","expense")];
    });
    assert.deepEqual(actual,[[["2026-12-01","2026-12-02"],["2026-12-09","2026-12-10"]],"c_byt",2,1,"c_ku","c_byt"]);
    assert.deepEqual(await page.evaluate(()=>ww23PdfRowsTinkoff([
      "01.10.26 18:02 02.10.26 Кафе −1 000,55 ₽ −1 000,55 ₽",
      "02.10.2026 03.10.2026 +5 000.00 RUB +5 000.00 RUB Пополнение 1234"
    ])),[["01.10.26","Кафе","-1000.55"],["02.10.2026","Пополнение","+5000.00"]]);
    assert.deepEqual(await page.evaluate(()=>{
      const sample=S.transactions[0];
      const input={acc:sample.accountId,pdf:true,items:[{...sample,note:"Другой текст в PDF"}]};
      wwCheckImport(input);
      return [input.items[0].skip,input.items[0].dup];
    }),[true,"Совпадают дата и сумма"]);
    assert.deepEqual(errors,[]);
    console.log("Расшифровка, периоды, правила и форматы Т-Банка проверены");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
