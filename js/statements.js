/* Сверка периодов и чтение текстовых банковских выписок на устройстве. */
const WalletStatements=(()=>{
  "use strict";
  const el=id=>document.getElementById(id);
  const fmt=d=>d.split("-").reverse().join(".");
  const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && WalletFinance.plus(d,0)===d;
  const span=(a,b)=>a===b?fmt(a):fmt(a)+" — "+fmt(b);
  function gaps(periods,from,to){
    const missing=[];
    let next=from;
    for(const p of periods.slice().sort((x,y)=>x.from.localeCompare(y.from))){
      if(p.to<next || p.from>to) continue;
      if(p.from>next) missing.push([next,WalletFinance.plus(p.from,-1)]);
      if(p.to>=to) return missing;
      next=WalletFinance.plus(p.to,1);
    }
    if(next<=to) missing.push([next,to]);
    return missing;
  }
  function history(id,existing){
    const index=existing||new Map(S.transactions.map(t=>[t.id,t]));
    const confirmed=[], pending=[];
    for(const b of S.importBatches||[]){
      if(b.cancelledAt) continue;
      const rows=b.entries.map(([k])=>index.get(k)).filter(t=>t?.accountId===id);
      if(!rows.length && b.statement?.accountId!==id) continue;
      const dates=rows.map(t=>t.date).sort();
      if(b.statement?.accountId===id && rows.length===b.entries.length &&
         rows.every(t=>t.date>=b.statement.from && t.date<=b.statement.to)) confirmed.push({...b.statement,label:b.source});
      else pending.push({label:b.source,from:dates[0]||b.from,to:dates.at(-1)||b.to});
    }
    const manual=S.settings["statementDates_"+id]||[];
    return {periods:[...confirmed,...manual].filter(p=>valid(p.from)&&valid(p.to)),pending,manual};
  }
  function open(accountId,start,end){
    const accounts=S.accounts.filter(a=>!a.archived);
    const id=accounts.find(a=>a.id===accountId)?.id||accounts[0]?.id;
    if(!id) return toast("Сначала добавь счёт");
    const {periods,pending,manual}=history(id);
    const today=todayStr(), first=periods.concat(pending).map(x=>x.from).sort()[0];
    const from=start||[first||today,today.slice(0,7)+"-01"].sort()[0],to=end||today;
    const missing=gaps(periods,from,to);
    const latest=S.transactions.filter(t=>t.accountId===id && t.date<=today).map(t=>t.date).sort().at(-1);
    const fields=(prefix,a,b)=>`<div class="wo-fields"><label>С<input type="date" id="${prefix}-from" value="${esc(a)}"></label><label>По<input type="date" id="${prefix}-to" value="${esc(b)}"></label></div>`;
    WalletPlan.modal("Периоды выписок",`<div class="wo">
      <select aria-label="Счёт выписки" id="ws-account" style="width:100%">${accounts.map((a,i)=>'<option value="'+i+'" '+(a.id===id?'selected':'')+'>'+esc(a.name)+'</option>').join("")}</select>
      <p class="sub">Последняя операция · ${latest?fmt(latest):"нет записей"}</p>
      ${fields("ws",from,to)}
      <h4>${missing.length?"Нужна проверка":"Весь период подтверждён"}</h4>
      ${missing.map(([a,b])=>WalletPlan.line(span(a,b),"Нет выписки","neg")).join("")}
      <p class="sub">Учитываем полные выписки и отмеченные вручную даты. Пробел означает отсутствие подтверждения. В эти дни могло не быть операций.</p>
      <div class="wf-actions"><button class="btn btn-primary" id="ws-upload">Загрузить выписку</button><button class="btn btn-ghost" onclick="wwImportHistory()">История</button></div>
      <h4>Подтверждённые периоды</h4>
      ${periods.map(p=>WalletPlan.line(span(p.from,p.to),p.label?esc(p.label):'<button class="btn btn-ghost btn-sm" data-clear="'+manual.indexOf(p)+'">Снять отметку</button>')).join("")||"Пока нет"}
      ${pending.length?'<details><summary>Без подтверждения · '+pending.length+'</summary><p class="sub">Даты отдельных операций, частичные или старые загрузки</p>'+pending.map(p=>WalletPlan.line(esc(p.label),span(p.from,p.to))).join("")+'</details>':""}
      <details><summary>Отметить сверенный период вручную</summary>
      <p class="sub">Для старой выписки или дней без движения денег. Сначала сверь суммы с банком.</p>
      ${fields("ws-mark",...(missing[0]||[from,to]))}
      <button class="btn btn-ghost" id="ws-mark">Подтвердить даты</button></details></div>`);
    el("ws-account").onchange=e=>open(accounts[e.target.value].id);
    const dates=k=>[el(k+"-from").value,el(k+"-to").value];
    const check=([a,b])=>valid(a)&&valid(b)&&a<=b&&b<=today;
    el("ws-from").onchange=el("ws-to").onchange=()=>{
      const pair=dates("ws");
      if(check(pair)) open(id,...pair); else toast("Проверь даты. Будущие дни недоступны");
    };
    el("ws-upload").onclick=()=>WalletReview.upload(id);
    function write(list){
      if(isObserver()) return;
      S.settings["statementDates_"+id]=list;
      save();open(id,from,to);
    }
    el("ws-mark").onclick=()=>{
      const pair=dates("ws-mark");
      if(!check(pair)) return toast("Проверь даты. Будущие дни недоступны");
      if(!gaps(periods,...pair).length) return toast("Уже подтверждено");
      write(manual.concat({from:pair[0],to:pair[1]}));
    };
    document.querySelectorAll("#modal [data-clear]").forEach(b=>b.onclick=()=>write(manual.filter((_,i)=>i!==+b.dataset.clear)));
  }
  function period(lines){
    const m=lines.slice(0,40).join(" ").match(/(?:за период|период|выписка по сч[её]ту)\s*:?\s*(?:с\s*)?(\d{2}\.\d{2}\.\d{4})\s*(?:по|[-–—])\s*(\d{2}\.\d{2}\.\d{4})/i);
    if(!m) return;
    const from=ww23ParseDate(m[1]),to=ww23ParseDate(m[2]);
    if(valid(from)&&valid(to)&&from<=to) return {from,to};
  }
  async function pdf(file,accountId){
    if(isObserver()) return;
    let task;
    try{
      toast("Читаю выписку на устройстве…");
      const lib=await import("./pdf/pdf.min.js");
      lib.GlobalWorkerOptions.workerSrc=new URL("js/pdf/pdf.worker.min.js",document.baseURI).href;
      task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true});
      const doc=await task.promise,lines=[];
      for(let i=1;i<=doc.numPages;i++){
        const page=await doc.getPage(i);
        lines.push(...ww23PdfLines(await page.getTextContent()));
        page.cleanup();
      }
      const s=ww23PdfRowsSber(lines),t=ww23PdfRowsTinkoff(lines);
      const rows=s.length>t.length?s:t;
      if(!rows.length) return wwAlert("Нужна текстовая рублёвая выписка Сбера или Т-Банка. Для скана или другого формата выбери CSV или Excel.",{title:"Операции не распознаны"});
      const candidates=lines.filter(x=>/^\d\d\.\d\d\.\d{2,4}\s+(?:\d{1,2}:\d\d|\d\d\.\d\d\.)/.test(x) ||
        (rows===t && /^\d\d\.\d\d\.\d{2,4}\s+/.test(x) && /₽|RUB|RUR/.test(x))).length;
      ww23Csv={rows:[["Дата","Описание","Сумма"],...rows],hasHeader:true,src:"pdf",source:file.name||"PDF",accountId,
        bank:rows===s?"Сбер":"Т-Банк",period:period(lines),unread:Math.max(0,candidates-rows.length)};
      ww23CsvModal();
    }catch(e){
      wwAlert(e.name==="PasswordException"?"Выбери копию без пароля.":"Не удалось прочитать PDF. Проверь файл или выбери CSV либо Excel.",{title:"Импорт выписки"});
    }finally{if(task) await task.destroy();}
  }
  return {open,history,gaps,pdf,period,valid};
})();
