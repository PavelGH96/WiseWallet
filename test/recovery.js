"use strict";
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const url = "https://wise.test/index.html";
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
    const pass="Test-Vault-123", next="Second-Password";
    const submit=async v=>{
      await page.fill("#ww-dlg-in",v);
      await page.click("#ww-dlg-ok");
    };
    await page.evaluate(()=>{
      nav("vault");ww40Tab("passwords");
      S.passwords=[{id:"sample",title:"Sample",password:"sample-secret"}];
      void ww23Enable();
    });
    await submit(pass);await submit(pass);
    const setup="#ww23-recovery button:first-of-type", forgot='button[onclick="ww23Recover()"]';
    await page.waitForSelector(setup);
    await page.evaluate(()=>ww23LockNow());
    await page.click(forgot);
    assert.match(await page.innerText("#ww-dlg"),/Код ещё не создан/);
    await page.click("#ww-dlg-ok");
    await page.fill("#ww23-mp",pass);await page.press("#ww23-mp","Enter");
    await page.click(setup);await submit(pass);
    const code=await page.locator("#ww23-code").innerText({timeout:3000});
    await page.context().grantPermissions(["clipboard-read","clipboard-write"]);
    await page.click("#ww23-code-box button");
    assert.ok(await page.evaluate(async c=>await navigator.clipboard.readText()===c,code));
    await submit("bad");
    assert.ok(await page.isVisible("#ww23-code"));
    await page.evaluate(()=>{
      window.testSave=save;
      save=()=>{window.testSave();throw Error("post-save UI")};
    });
    await submit(code);
    await page.waitForSelector("#ww23-recovery [data-verify]:visible");
    await page.evaluate(()=>{save=window.testSave});
    assert.match(await page.innerText("#ww23-recovery"),/код активен/);
    const persisted=await page.evaluate(()=>JSON.parse(localStorage.getItem(LS_KEY)).pwVault.recovery.ct);
    await page.click("[data-verify]");await submit(code);
    await page.getByText("Код проверен и подходит для восстановления.",{exact:true}).first().waitFor();
    assert.equal(await page.evaluate(()=>S.pwVault.recovery.ct),persisted);
    await page.click(setup);await submit(pass);
    const rejected=await page.innerText("#ww23-code");
    await page.evaluate(()=>{save=()=>false});
    await submit(rejected);
    await page.locator("#ww23-recovery").getByText(/Код не сохранён/).waitFor();
    await page.evaluate(()=>{save=window.testSave});
    assert.equal(await page.evaluate(()=>S.pwVault.recovery.ct),persisted);
    await page.waitForFunction(()=>!!S.pwVault.recovery);
    assert.ok(!await page.$("#ww23-code"));
    const editHints=()=>page.getByRole("button",{name:"Мои подсказки"}).click();
    await editHints();
    await page.fill("#ww23-hint-pass","Памятная прогулка <b>парк</b>");
    await page.fill("#ww23-hint-code",code);
    await page.click("#ww23-hint-save");
    assert.match(await page.innerText("#ww23-edit-hints [role=alert]"),/Убери/);
    await page.fill("#ww23-hint-code","Синяя папка");
    await page.click("#ww23-hint-save");
    await editHints();
    assert.equal(await page.inputValue("#ww23-hint-code"),"Синяя папка");
    await page.fill("#ww23-hint-code","Зелёная папка");
    await page.click("#ww23-hint-save");
    assert.ok(await page.evaluate(()=>!JSON.stringify(S).includes("папка")));
    await page.evaluate(async()=>{
      WW23.cache.push({id:"second",title:"newer",password:"new-secret"});
      await ww23Persist();ww23LockNow();
    });
    assert.ok(!await page.locator("#ww23-hints").evaluate(el=>el.open));
    await page.click("#ww23-hints summary");
    assert.match(await page.innerText("#ww23-hints"),/Памятная прогулка <b>парк<\/b>/);
    assert.match(await page.innerText("#ww23-hints"),/Зелёная папка/);
    const data=()=>page.evaluate(()=>JSON.stringify(S.pwVault));
    const original=await data();
    assert.ok(!original.includes("secret")&&!original.includes(code.replaceAll("-","").toLowerCase()));
    await page.click(forgot);await submit("0".repeat(64));await page.waitForTimeout(300);
    assert.equal(await data(),original);
    assert.ok(await page.evaluate(()=>!WW23.key));
    await page.click(forgot);await submit(code);
    await page.getByText("Новый мастер-пароль",{exact:true}).waitFor();
    await page.click("#ww-dlg-cancel");
    assert.equal(await data(),original);
    await page.click(forgot);await submit(code);
    await page.getByText("Новый мастер-пароль",{exact:true}).waitFor();
    await submit(next);await submit(next);
    await page.waitForSelector(setup);
    assert.deepEqual(await page.evaluate(async()=>{
      ww23LockNow();
      return [!!S.pwVault.recovery,await ww23OpenVault("Test-Vault-123"),await ww23OpenVault("Second-Password"),WW23.cache[1].password,WW23.key.extractable];
    }),[false,false,true,"new-secret",false]);
    assert.equal(await page.locator("#ww23-hints").count(),0);
    await page.evaluate(()=>renderPasswords());
    await page.click(setup);await submit(next);
    const replacement=await page.innerText("#ww23-code");
    await submit(replacement);
    await page.waitForFunction(()=>!!S.pwVault.recovery);
    await page.click(setup);await submit(next);
    await page.waitForSelector("#ww23-code");
    await page.click("#ww-dlg-cancel");
    await page.evaluate(()=>ww23LockNow());
    await page.click(forgot);await submit(replacement);
    await page.getByText("Новый мастер-пароль",{exact:true}).waitFor();
    await page.click("#ww-dlg-cancel");
    assert.deepEqual(errors,[]);
    console.log("Создание и подтверждение кода, неверный код, отмена, восстановление новых записей и смена пароля проверены");
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
