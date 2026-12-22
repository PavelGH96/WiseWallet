/* v4.47. Изолированный браузер, синтетическая сессия, без сетевых запросов. */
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
    const checks = await page.evaluate(async () => {
      const passed = [];
      function check(name, ok) {
        if (!ok) throw Error(name);
        passed.push(name);
      }
      const el = id => document.getElementById(id);
      S.accounts[0].balance0 = 10000;
      S.transactions = []; S.recurring = []; S.credits = []; save();
      openTransferModal();
      el("tr-amount").value = "3000"; saveTransfer();
      const ids = S.transactions.map(t => t.id);
      check("перевод сохраняет общий остаток", balance() === 10000 && ids.length === 2);
      check("перевод не продлевает серию", !ww46Streak().loggedToday && ww46Summary().txToday === 0);
      editTx(ids[1]);
      el("tr-amount").value = "120.55"; saveTransfer();
      check("правка поступления меняет обе стороны без замены идентификаторов",
        S.transactions.length === 2 && S.transactions.every(t => ids.includes(t.id) && t.amount === 120.55));
      delTx(ids[0]);
      check("удаление списания убирает пару", !S.transactions.length && balance() === 10000);
      el("ww-undo-btn").click();
      check("отмена возвращает обе стороны", S.transactions.length === 2 && balance() === 10000);
      _ww331Sel.add(ids[1]); ww331BulkDate();
      el("ww331-bulkdate").value = "2025-06-01"; ww331BulkDateApply();
      check("массовое изменение даты не разбивает перевод", S.transactions.every(t => t.date === "2025-06-01"));
      let sheet;
      window.XLSX = { utils: { aoa_to_sheet(rows) { sheet = rows; return {}; }, book_new() {}, book_append_sheet() {} }, writeFile() {} };
      exportXlsx();
      const removing = ww331BulkDelete(); el("ww-dlg-ok").click(); await removing;
      check("массовое удаление убирает обе стороны", !S.transactions.length);
      check("импорт одной строки перевода отклонён", wwImportSheet(sheet.slice(0,2)).added === 0);
      const result = wwImportSheet(sheet);
      check("выгрузка и загрузка таблицы сохраняют пару", result.added === 2 && wwTransferPair(S.transactions[0].transfer) && !monthTx("2025-06").length);
      check("повторная загрузка пары не создаёт перевод",wwImportSheet(sheet).duplicates===2 && S.transactions.length===2);
      const sample = [[],[todayStr(),"доход","Зарплата",S.accounts[0].name,100,"Аванс"]];
      check("повтор XLSX не меняет историю",wwImportSheet(sample).added===1 && !wwImportSheet(sample).added);
      const row={date:todayStr(),amount:100,description:"  АВАНС  ",kind:"income"};
      ww37ToReview([row,row,{...row,amount:100.01},{...row,description:"Премия"},{...row,kind:"expense"}],[]);
      const flags=()=>ww23Review.items.map(x=>Number(x.skip)).join("");
      check("история, регистр, точность суммы, назначение и тип",flags()==="11000");
      wwReviewAccount(S.accounts[1].id);
      check("другой счёт и повтор внутри файла",flags()==="01000" && ww23Review.items[1].dup==="Повтор в файле");
      ww23RevAll(true);
      check("массовый выбор пропускает повторы",flags()==="01000");
      ww23RevToggle(1,true);
      check("отдельную покупку можно включить",flags()==="00000");
      wwReviewAccount(S.accounts[0].id);
      check("смена счёта отменяет разрешение на повтор",flags()==="11000");
      ww23RevAmt(0,"125");
      check("пересчёт после правки",flags()==="01000");
      ww23RevAll(false); ww23RevToggle(0,true);
      const review=ww23Review, take=[review.items[0]];
      take[0].categoryId="c_salary";
      const synced={...S.transactions.at(-1),id:"synced",amount:125};
      S.transactions.push(synced);
      const count=S.transactions.length;
      ww23ReviewCommit(review,take,0,0);
      check("совпадение после синхронизации блокирует запись",S.transactions.length===count && take[0].skip);
      ww23RevToggle(0,true);
      ww23ReviewCommit(review,take,0,0); ww23ReviewCommit(review,take,0,0);
      check("ручное подтверждение и защита от двойного нажатия",S.transactions.length===count+1);
      const statement=[["Дата","Описание","Сумма"],[todayStr(),"Аванс","100"],[todayStr(),"Новый доход","300"]];
      ww23FromRows(statement,"<май>.csv");
      check("предпросмотр отмечает существующий доход",el("ww23-csv-prev").textContent.includes("повторов (сняты галочки): 1"));
      el("csv-acc").value=S.accounts[1].id; el("csv-acc").onchange();
      check("предпросмотр учитывает выбранный счёт",!el("ww23-csv-prev").textContent.includes("повторов"));
      el("csv-acc").value=S.accounts[0].id; ww23CsvReview();
      check("пересекающиеся выписки оставляют новую строку",flags()==="10");
      ww23RevCat(1,"c_salary"); ww23ReviewImport();
      ww23FromRows(statement); ww23CsvReview();
      check("повторный импорт всей выписки отключён",flags()==="11" && el("ww23-rev-go").disabled);
      closeModal(); ww23Review=null;
      const batches=S.importBatches, last=batches.at(-1);
      check("история содержит только непустые импорты",batches.length===4 && last.entries.length===1 && last.income===300 && batches[2].source==="Скриншот");
      check("история сохранена на устройстве",JSON.parse(localStorage.getItem(LS_KEY)).importBatches.length===4);
      el("ww-import-history").click();
      check("название выписки показано как текст",el("ww-import-list").textContent.includes("<май>.csv"));
      const before=S.transactions.length;
      const refuse=wwCancelImport(last.id); el("ww-dlg-cancel").click(); await refuse;
      check("отказ оставляет все операции",S.transactions.length===before);
      const race=wwCancelImport(last.id); S.transactions.at(-1).amount=310;
      el("ww-dlg-ok").click(); await race;
      check("изменение во время подтверждения требует проверки",S.transactions.length===before);
      const remove=wwCancelImport(last.id);
      check("показано предупреждение об изменённых строках",el("ww-dlg").textContent.includes("изменённых"));
      el("ww-dlg-ok").click(); await remove;
      check("удалена только выбранная загрузка",S.transactions.length===before-1 && S.transactions.includes(synced) && last.cancelledAt && el("ww-import-list").textContent.includes("Отменено"));
      const removePair=wwCancelImport(batches[0].id); el("ww-dlg-ok").click(); await removePair;
      check("отмена Excel убирает обе стороны перевода",S.transactions.length===before-3 && !S.transactions.some(t=>t.transfer));
      closeModal();
      ww23FromRows(statement); ww23CsvReview();
      check("после отмены можно повторно загрузить выписку",flags()==="10");
      closeModal(); ww23Review=null;
      check("неизвестный счёт не заменяется первым", !wwImportSheet([[],[todayStr(),"доход","","Нет такого",200]]).added);
      S.transactions = [];
      const ym = todayStr().slice(0,7), next = ymShift(ym,1);
      openTxModal({type:"income",amount:5000}); el("tx-date").value = next + "-15"; await saveTx();
      check("будущий доход не доступен сейчас", balance() === 10000 && ww46Summary().free === 10000 && ww318Free().total === 10000);
      check("прогноз ограничен концом месяца", projectedBalanceEnd(ym) === 10000 && projectedBalanceEnd(next) === 15000 && flowSeries()[0].v === 15000);
      check("доход не продлевает серию", !ww46Streak().loggedToday);
      openTxModal({type:"income",amount:1}); el("tx-amount").value = "0.004"; await saveTx();
      check("сумма меньше половины копейки не записана", S.transactions.length === 1); closeModal();
      const original = Storage.prototype.setItem;
      const fail = key => { Storage.prototype.setItem = function(k,v) {
        if (k === key) throw new DOMException("full","QuotaExceededError");
        return original.call(this,k,v);
      }; };
      fail(LS_KEY);
      openTxModal({type:"income", amount:333}); await saveTx();
      check("сбой записи виден без ложного подтверждения", el("ww-unsaved") && !el("toast").textContent.includes("записан") &&
        JSON.parse(localStorage.getItem(LS_KEY)).transactions.length === 1);
      Storage.prototype.setItem = original;
      el("ww-unsaved").querySelector("button").click();
      check("повторная запись без дубля", !el("ww-unsaved") && JSON.parse(localStorage.getItem(LS_KEY)).transactions.length === 2);
      const current = localStorage.getItem(LS_KEY);
      for (const bad of [{transactions:[],categories:[]}, {...seedState(),backupVersion:999}, {...seedState(),transactions:[null]}]) {
        let rejected = false;
        try { wwInstallBackup(bad); } catch { rejected = true; }
        check("некорректная копия отклонена без записи", rejected && localStorage.getItem(LS_KEY) === current);
      }
      for (const key of [WW2K.snap, LS_KEY]) {
        fail(key);
        let rejected = false;
        try { wwInstallBackup(seedState()); } catch { rejected = true; }
        Storage.prototype.setItem = original;
        check("безопасный отказ при ошибке записи " + key, rejected && S.transactions.length === 2 && localStorage.getItem(LS_KEY) === current);
      }
      return passed;
    });
    if (process.env.WW_XLSX) {
      await page.addScriptTag({path: process.env.WW_XLSX});
      const download = page.waitForEvent("download");
      await page.evaluate(() => {
        openTransferModal();
        document.getElementById("tr-amount").value = "123.45";
        saveTransfer();
        exportXlsx();
      });
      const path = await (await download).path();
      await page.evaluate(() => { S.transactions = []; });
      await page.setInputFiles("#import-xlsx-file", path);
      await page.waitForFunction(() => S.transactions.length === 4);
      assert.equal(await page.evaluate(() => {
        const t = S.transactions.find(x => x.transfer);
        const pair = wwTransferPair(t.transfer);
        return pair.out.amount === 123.45 && pair.inc.amount === 123.45 && balance() === 10333;
      }), true);
      checks.push("повторное чтение файла SheetJS в браузере");
      await page.evaluate(() => { S.transactions = S.transactions.filter(t => !t.transfer); save(); });
    }
    const json = page.waitForEvent("download");
    await page.evaluate(() => exportJson());
    const exported = JSON.parse(fs.readFileSync(await (await json).path(), "utf8"));
    assert.equal(await page.evaluate(data => wwCheckBackup(data).transactions.length, exported), 2);
    checks.push("экспорт JSON проходит проверку формата");
    await page.setInputFiles("#import-file", { name:"broken.json", mimeType:"application/json",
      buffer:Buffer.from('{"categories":[],"transactions":[]}') });
    await page.click("#ww-dlg-ok");
    assert.equal(await page.evaluate(() => S.transactions.length), 2);
    checks.push("неполный JSON не меняет данные");
    const backup = await page.evaluate(() => JSON.stringify(seedState()));
    const upload = () => page.setInputFiles("#import-file", { name:"backup.json", mimeType:"application/json", buffer: Buffer.from(backup) });
    await upload();
    await page.click("#ww-dlg-cancel");
    assert.equal(await page.evaluate(() => S.transactions.length), 2);
    checks.push("отмена восстановления сохраняет данные");
    await upload();
    await Promise.all([page.waitForEvent("load"), page.click("#ww-dlg-ok")]);
    assert.deepEqual(await page.evaluate(() => [S.transactions.length, JSON.parse(ww2Snapshots().at(-1).data).transactions.length]), [0, 2]);
    checks.push("копия старого формата восстановлена, исходные данные сохранены");
    await page.setInputFiles("#import-file",{name:"history.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(exported))});
    await Promise.all([page.waitForEvent("load"),page.click("#ww-dlg-ok")]);
    assert.equal(await page.evaluate(()=>S.importBatches.filter(b=>b.cancelledAt).length),2);
    checks.push("восстановление истории импортов из JSON");
    // Сохраняем свёрнутую панель и открываем приложение на узком экране.
    await page.evaluate(() => { S.settings.railCollapsed = true; wwPersist(); });
    await page.reload();
    await page.evaluate(() => nav("dashboard"));
    await page.locator("#ww318-hero").waitFor({state:"visible", timeout:3000});
    await page.addStyleTag({ content: ".main{transition:none!important}" });
    for (const width of [320, 375, 390, 430, 820, 821, 1280, 390]) {
      await page.setViewportSize({ width, height: 844 });
      const rect = await page.locator("#ww318-hero").boundingBox();
      const left = await page.locator(".main").evaluate(el => getComputedStyle(el).marginLeft);
      assert.equal(left, width <= 820 ? "0px" : "76px");
      if (width <= 820) {
        assert.ok(rect.height > 0 && rect.width > 0 && Math.abs(rect.x - (width - rect.x - rect.width)) < 1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      }
    }
    checks.push("дашборд центрирован при скрытой боковой панели и изменении ширины");
    await page.setViewportSize({width:1280, height:844});
    await page.evaluate(() => { S.settings.menuMode = "top"; ww430SyncTop(); });
    assert.equal(await page.locator(".main").evaluate(el => getComputedStyle(el).marginLeft), "0px");
    await page.evaluate(() => { S.settings.menuMode = "left"; ww430SyncTop(); toggleRailCollapse(); });
    assert.equal(await page.locator(".main").evaluate(el => getComputedStyle(el).marginLeft), "250px");
    checks.push("верхнее и развёрнутое боковое меню сохраняют свои отступы");
    assert.deepEqual(errors, []);
    console.log(checks.join("\n"), "\nВсе проверки прошли:", checks.length);
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
