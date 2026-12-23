/* Суммы отчётов и расчёта кредитов в копейках. Все сценарии локальны для окна. */
(()=>{
  "use strict";
  const {actions,button,modal,line,rub,field,read,valid}=WalletPlan;
  const {cents,sum,payoff,household}=WalletFinance;
  const id=k=>document.getElementById(k);
  const title=ym=>MONTHS[+ym.slice(5,7)-1]+" "+ym.slice(0,4);
  const ratio=(n,total)=>total?(100*n/total).toLocaleString("ru-RU",{maximumFractionDigits:1})+"%":"—";
  const stat=(name,v)=>'<div class="wo-stat"><small>'+name+'</small><b>'+v+'</b></div>';
  const stats=(...items)=>'<div class="wo-stats">'+items.join("")+'</div>';
  const date=d=>d.split("-").reverse().join(".");
  const total=list=>sum(list,t=>cents(t.amount));
  const person=t=>WW80_WHOSE.find(w=>w.id===t.whose)?.id||"";
  const cname=t=>cat(t.categoryId)?.name||"Без категории";
  const signed=n=>(n>0?"+":"")+rub(n);
  function categories(list){
    const map=new Map();
    for(const t of list){
      const k=t.categoryId||"";
      if(!map.has(k)) map.set(k,{name:cname(t),items:[],amount:0});
      const row=map.get(k);
      row.items.push(t);row.amount+=cents(t.amount);
    }
    return [...map.values()].sort((a,b)=>b.amount-a.amount);
  }
  function detail(row){
    return '<details class="rp-detail"><summary>'+esc(row.name)+' · '+rub(row.amount)+' ('+row.items.length+')</summary>'+
      row.items.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(t=>line(esc(t.note||cname(t))+'<small>'+date(t.date)+' · '+esc(acc(t.accountId)?.name||"Счёт")+'</small>',rub(cents(t.amount)))).join("")+'</details>';
  }
  function data(ym){
    const today=todayStr(), now=today.slice(0,7), prior=ymShift(ym,-1);
    const end=month=>month+"-"+String(ww316DimOf(month)).padStart(2,"0");
    const until=ym===now?today:end(ym);
    const before=ym===now?prior+"-"+String(Math.min(+today.slice(8),ww316DimOf(prior))).padStart(2,"0"):end(prior);
    const rows=S.transactions.filter(t=>!t.transfer && !t.tags?.includes("корректировка") && t.date<=today);
    const current=rows.filter(t=>t.date.startsWith(ym+"-")&&t.date<=until);
    const prev=rows.filter(t=>t.date.startsWith(prior+"-")&&t.date<=before);
    const expenses=list=>list.filter(t=>t.type==="expense");
    const spent=expenses(current),previous=expenses(prev);
    const income=total(current.filter(t=>t.type==="income"));
    return {ym,until,before,spent,previous,income,expense:total(spent),prior:total(previous),current,prev};
  }
  function show(key,ym=periodAnchorYm()){
    const pages={monthly:"Отчёт за месяц",members:"Семья",economy:"Экономия"};
    const d=data(ym);
    modal(pages[key],`<div class="wo rp">
      <div class="wo-options">${Object.entries(pages).map(([k,label])=>'<button data-report="'+k+'" aria-pressed="'+(key===k)+'">'+(k==="monthly"?"Итоги":label)+'</button>').join("")}</div>
      <div class="wf-month"><button class="btn btn-ghost btn-sm" id="rp-prev">Назад</button><b>${title(ym)}</b><button class="btn btn-ghost btn-sm" id="rp-next">Вперёд</button></div>
      <small>По ${date(d.until)} · без переводов и корректировок</small>
      <div id="rp-body"></div></div>`);
    document.querySelectorAll("#modal [data-report]").forEach(b=>b.onclick=()=>show(b.dataset.report,ym));
    id("rp-prev").onclick=()=>show(key,ymShift(ym,-1));
    id("rp-next").onclick=()=>show(key,ymShift(ym,1));
    const host=id("rp-body");
    if(ym>todayStr().slice(0,7)) {host.textContent="За будущий месяц пока нет фактических расходов.";return;}
    ({monthly,members,economy})[key](host,d);
  }
  for(const key of ["monthly","members","economy"]) actions[key]=()=>show(key);

  function members(host,d){
    const h=household(d.spent,d.ym,d.until,WW80_WHOSE,S.settings["familyLimits_"+d.ym]||{});
    host.innerHTML=line("Расходы семьи",rub(h.expense))+
      '<small>Сравнение с предыдущим месяцем по '+date(d.before)+'. Общие покупки показаны отдельно.</small>'+
      h.rows.map(r=>{
        const list=d.spent.filter(t=>person(t)===(r.id||""));
        const last=total(d.previous.filter(t=>person(t)===(r.id||"")));
        return `<details class="rp-detail"><summary>${esc(r.name)} · ${rub(r.amount)} · ${ratio(r.amount,h.expense)}</summary>
          ${line("Операций",list.length)}${line("Средняя покупка",list.length?rub(Math.round(r.amount/list.length)):"—")}
          ${line("Изменение расходов",d.prev.length?signed(r.amount-last):"Нет данных")}
          ${r.limit?line(r.amount>r.limit?"Сверх лимита":"Остаток лимита",rub(Math.abs(r.limit-r.amount))):""}
          ${categories(list).map(detail).join("")}</details>`;
      }).join("");
  }
  function savingsRows(d){
    const planned=new Set(S.recurring.filter(r=>r.type==="expense"&&!S.skipped?.[r.id+":"+d.ym]).map(r=>r.categoryId));
    const linked=new Set(Object.values(S.ww30Tx||{}).flat());
    return categories(d.spent.filter(t=>!t.creditId && !linked.has(t.id) && !planned.has(t.categoryId) &&
      t.categoryId && t.categoryId!=="c_credit" && !t.needsReview)).map(r=>({...r,
      suggested:/кафе|ресторан|развлеч|досуг|такси|маркетплейс|доставк[аи] еды|кино|хобби/i.test(r.name)}));
  }
  function economy(host,d){
    const rows=savingsRows(d);
    if(!rows.length){host.textContent="Нет покупок с подтверждённой категорией вне регулярных расходов и кредитов.";return;}
    host.innerHTML=`<h4>Какие расходы можно сократить?</h4>
      <small>Пример выбора по названию категории. Убери необходимые покупки из расчёта, сняв отметку с категории. Исключены кредиты, категории регулярных платежей и операции на проверке.</small>
      <div id="rp-saving" aria-live="polite"></div>
      <label>Сократить на <b id="rp-percent">20%</b><input type="range" min="0" max="100" step="5" value="20" id="rp-rate"></label>
      ${rows.map((r,i)=>`<section class="wo-cost"><label class="wo-check"><input type="checkbox" data-cost="${i}" ${r.suggested?"checked":""}>${esc(r.name)} · ${rub(r.amount)}</label>${detail({...r,name:"Покупки"})}</section>`).join("")}`;
    function calc(){
      const rate=+id("rp-rate").value;
      const base=sum([...host.querySelectorAll("[data-cost]:checked")],b=>rows[b.dataset.cost].amount);
      id("rp-percent").textContent=rate+"%";
      id("rp-saving").innerHTML=stats(stat("Можно сэкономить",rub(Math.round(base*rate/100))),stat("Выбрано",rub(base)),stat("После сокращения",rub(base-Math.round(base*rate/100))));
    }
    host.oninput=calc;calc();
  }
  function monthly(host,d){
    if(!d.current.length){host.innerHTML='<p>За месяц ещё нет операций.</p>'+button("Проверить выписки","statements");return;}
    const net=d.income-d.expense, top=categories(d.spent), prev=categories(d.previous);
    const growth=top.map(r=>({...r,delta:r.amount-(prev.find(p=>p.items[0].categoryId===r.items[0].categoryId)?.amount||0)})).sort((a,b)=>b.delta-a.delta)[0];
    const discretionary=savingsRows(d).filter(r=>r.suggested);
    const unassigned=total(d.spent.filter(t=>!person(t)));
    const advice=[];
    if(net<0) advice.push("Расходы превысили поступления на "+rub(-net)+". Проверь ближайшие списания в прогнозе.");
    if(growth?.delta>0 && d.prev.length) advice.push("Больше всего выросли расходы в категории «"+esc(growth.name)+"» · "+signed(growth.delta)+". Проверь крупные покупки ниже.");
    if(discretionary.length) advice.push("Если сократить выбранные по умолчанию категории во вкладке «Экономия» на 20%, освободится "+rub(Math.round(sum(discretionary,r=>r.amount)/5))+".");
    if(unassigned) advice.push("Уточни, чьи расходы на "+rub(unassigned)+", чтобы сравнить личные бюджеты.");
    if(!advice.length) advice.push("Сверь выписки перед распределением остатка на цели и досрочные платежи.");
    const loans=total(d.spent.filter(t=>t.creditId||t.categoryId==="c_credit"));
    host.innerHTML=stats(stat("Доходы минус расходы",rub(net)),stat("Доходы",rub(d.income)),stat("Расходы",rub(d.expense)))+
      line("Изменение расходов к прошлому месяцу",d.prev.length?signed(d.expense-d.prior):"Нет данных")+
      '<small>Сравнение по '+date(d.before)+'. Итоги зависят от полноты записей.</small>'+
      line("Платежи по кредитам",rub(loans)+" · "+(d.income?ratio(loans,d.income)+" дохода":"нет дохода"))+
      '<h4>Рекомендации</h4>'+advice.map(t=>'<p class="rp-tip">'+t+'</p>').join("")+
      '<div class="wf-actions">'+button("Выписки","statements")+button("Долги","debts")+button("Прогноз","outlook")+'</div>'+
      '<h4>Расходы по категориям</h4>'+top.map(detail).join("")+
      '<h4>Источники дохода</h4>'+categories(d.current.filter(t=>t.type==="income")).map(detail).join("");
  }
  actions.debts=()=>{
    const ym=todayStr().slice(0,7);
    const loans=S.credits.filter(c=>c.status==="active" && cents(c.balance)>0 && (!c.start || c.start.slice(0,7)<=ym));
    if(!loans.length) return modal("Долги","Нет активных кредитов с положительным остатком.");
    const balance=sum(loans,c=>cents(c.balance)),payment=sum(loans,c=>cents(c.payment));
    const income=sum(S.recurring.filter(r=>r.type==="income" && !S.skipped?.[r.id+":"+ym]),r=>cents(wwRecurIncomeAmount(r,ym)));
    const basic=payoff(loans,0,ym,"regular");
    modal("Когда будут закрыты кредиты",`<div class="wo rp">
      ${stats(stat("Общий долг",rub(balance)),stat("Платёж в месяц",rub(payment)),stat("Платежи от дохода",income?ratio(payment,income):"Нет плана"))}
      <small>Нагрузка по обычным платежам и плану доходов за ${title(ym)} · ${rub(income)}. Проверь остатки в банке.</small>
      <details><summary>Состав долга · ${loans.length}</summary>${loans.map(c=>line(esc(c.name)+'<small>'+Number(c.rate||0)+'% годовых · '+rub(cents(c.payment))+' в месяц</small>',rub(cents(c.balance)))).join("")}</details>
      <div class="wo-fields"><label>Стратегия<select id="rp-mode"><option value="regular">По графику</option><option value="rate">Высокая ставка</option><option value="small">Малый долг</option></select></label>
      ${field("more","Доплата в месяц, ₽",0)}</div>
      <div id="rp-results"></div>
      <small>Оценка со следующего месяца. Проценты начисляются раз в месяц на остаток по указанной годовой ставке. Ставка без значения считается нулевой. Льготные платежи учитываются без досрочного взноса по этому кредиту. Комиссии и будущие кредиты не включены. В ускоренных стратегиях высвободившиеся деньги идут на другие долги.</small>
      </div>`);
    const mode=id("rp-mode"), more=id("wf-more"), result=id("rp-results");
    function update(){
      const extra=read("more");
      if(!valid(extra)) {result.textContent="Укажи неотрицательную доплату.";return;}
      const r=mode.value==="regular"?basic:payoff(loans,extra,ym,mode.value);
      if(r.never) {result.innerHTML='<p class="rp-tip">При этих условиях долг не закрывается за 50 лет. Проверь платежи и ставки или увеличь доплату.</p>';return;}
      const end=r.schedule.at(-1), savings=basic.interest-r.interest;
      const series=[balance,...r.schedule.map(row=>row.left)];
      const max=Math.max(...series);
      const points=series.map((v,i)=>[i*600/(series.length-1),150-140*v/max]);
      const path=points.map(p=>p.join(",")).join(" ");
      let released=0;
      result.innerHTML=`<h4>Последний платёж · ${title(end.ym)}</h4>
        ${line("Срок",r.months+" мес.")}${line("Осталось процентов",rub(r.interest))}
        ${mode.value==="regular"||basic.never?"":line(savings>=0?"Экономия на процентах":"Больше процентов",rub(Math.abs(savings)))+line("Изменение срока",(r.months-basic.months)+" мес.")}
        ${r.first?line("Первая доплата · "+title(r.first.ym),esc(r.first.name)+" · "+rub(r.first.amount)):""}
        <div class="wo-day"><div class="wo-between"><small>Остаток долга</small><b id="rp-left"></b></div>
        <svg id="rp-plot" viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Общий долг по месяцам">
          <polygon points="0,150 ${path} 600,150" fill="var(--accent)" opacity=".10"/>
          <polyline points="${path}" fill="none" stroke="var(--accent)" stroke-width="3" vector-effect="non-scaling-stroke"/>
          <line id="rp-marker" y1="0" y2="155" stroke="currentColor" stroke-dasharray="4 4" stroke-width="2"/>
        </svg>
        <input aria-label="Месяц погашения" id="rp-month" type="range" min="0" max="${r.months}" value="1">
        <div class="wo-between"><small>${title(ym)}</small><small>${title(end.ym)}</small></div>
        <div id="rp-payment"></div></div>
        <h4>Закрытие кредитов</h4>
        ${r.closed.map(c=>{released+=c.payment;return line(esc(c.name)+'<small>'+title(c.ym)+'</small>',"−"+rub(c.payment)+'<small>Остаётся обязательных платежей · '+rub(payment-released)+'/мес.</small>');}).join("")}
        <small>Показано снижение обязательных платежей. В ускоренной стратегии эти деньги продолжают работать на досрочное погашение.</small>`;
      const slider=id("rp-month");
      function pick(){
        const i=+slider.value, row=r.schedule[i-1];
        id("rp-left").textContent=title(row?.ym||ym)+" · "+rub(series[i]);
        for(const x of ["x1","x2"]) id("rp-marker").setAttribute(x,points[i][0]);
        id("rp-payment").innerHTML=row?line("Платёж за месяц",rub(row.paid))+line("Начислено процентов",rub(row.charge))+line("Всего процентов начислено",rub(row.interest)):"Текущий остаток";
      }
      slider.oninput=pick;
      id("rp-plot").onclick=e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        slider.value=Math.round((e.clientX-rect.left)*r.months/rect.width);pick();
      };
      pick();
    }
    more.oninput=()=>{if(mode.value==="regular"&&read("more")>0) mode.value="rate";update();};
    mode.onchange=()=>{if(mode.value==="regular") more.value=0;update();};
    update();
  };
  function audit(raw){
    try{
      const data=wwCheckBackup(JSON.parse(raw));
      const vault=data.pwVault;
      if(vault){
        const size=v=>typeof v==="string"?atob(v).length:0;
        if(vault.v!==1 || size(vault.salt)!==16 || size(vault.iv)!==12 || size(vault.ct)<16 ||
          (vault.recovery && (size(vault.recovery.ct)!==48 || size(vault.recovery.iv)!==12))) return {error:"Повреждён формат хранилища"};
      }
      return {accounts:data.accounts.length,transactions:data.transactions.length,plain:!!data.passwords?.length,vault:!!vault};
    } catch {return {error:"Проверка не пройдена. Проверь формат и целостность JSON."};}
  }
  function status(a){
    if(a.error) return '<span class="neg">'+a.error+'</span>';
    return "Структура проверена · счетов "+a.accounts+" · операций "+a.transactions+
      (a.vault?" · есть зашифрованное хранилище":"")+(a.plain?' <b class="neg">Есть незашифрованные пароли</b>':"");
  }
  actions.safety=()=>{
    if(isObserver()) return toast("Доступно владельцу");
    let snapshots=[];
    try {
      const raw=JSON.parse(localStorage.getItem(WW2K.snap)||"[]");
      if(!Array.isArray(raw)) throw Error();
      snapshots=raw.slice().reverse().map(x=>({date:+x?.t,check:audit(x?.data)}));
    } catch {snapshots=[{check:{error:"Не удалось прочитать список копий"}}];}
    const last=snapshots.find(s=>!s.check.error && s.date>0 && s.date<=Date.now()+1000);
    const time=n=>new Date(n).toLocaleString("ru-RU",{dateStyle:"short",timeStyle:"short"});
    const plain=!!S.passwords?.length;
    const invalid=snapshots.filter(s=>s.check.error).length;
    modal("Безопасность и копии",`<div class="wo rp">
      ${line("PIN на устройстве",pinSet()?"Включён":"Не задан")}
      ${line("Вход по биометрии",ww36FaceIdSet()?"Настроен":"Не настроен")}
      ${line("Пароли",plain?"Есть открытые записи":ww23Enabled()?"Шифрование включено":"Нет записей",plain?"neg":"")}
      ${ww23Enabled()?line("Резервный код",S.pwVault.recovery?"Настроен":"Не создан"):""}
      ${line("Сохранение на устройстве",id("ww-unsaved")?"Есть несохранённые данные":"Нет предупреждений")}
      ${line("Последняя читаемая копия",last?time(last.date):"Нет")}
      ${!last||last.date<Date.now()-86400000?'<p class="rp-tip">За последние сутки нет проверенной локальной копии. Создай свежую копию.</p>':""}
      ${invalid?'<p class="rp-tip">Копий с ошибками · '+invalid+'. Проверь список ниже и сохрани отдельный файл.</p>':""}
      ${snapshots.some(s=>s.check.plain)?'<p class="rp-tip">В старых копиях есть открытые пароли. Храни устройство под защитой и проверь актуальность этих записей.</p>':""}
      <div class="wf-actions">${button("Создать копию","snapshot")}${button("Скачать JSON","download")}</div>
      <p class="sub">Сохраняются пять последних локальных копий. Очистка данных браузера удалит их. Финансовые данные в JSON доступны без пароля. Храни файл в защищённом месте.</p>
      <details><summary>Результаты проверки · ${snapshots.length}</summary>${snapshots.map(s=>'<p><b>'+(s.date?time(s.date):"Копия")+'</b><br>'+status(s.check)+'</p>').join("")||"Пока нет копий"}</details>
      <h4>Проверить файл без восстановления</h4>
      <input id="rp-file" aria-label="Резервная копия JSON" type="file" accept=".json,application/json">
      <p id="rp-validation" role="status"></p>
      <small>Проверка выполняется на устройстве. Проверяются структура файла, ссылки операций на счета и формат зашифрованных записей. Содержимое хранилища не расшифровывается. Проверить резервный код можно во вкладке «Пароли».</small></div>`);
    const output=id("rp-validation");
    id("rp-file").onchange=async e=>{
      const file=e.target.files[0];
      if(!file) return;
      if(file.size>32*1024*1024){output.textContent="Файл больше 32 МБ.";return;}
      try {const result=audit(await file.text()); if(e.target.files[0]===file) output.innerHTML=status(result);}
      catch {output.textContent="Не удалось прочитать файл";}
    };
  };
  actions.snapshot=()=>{
    if(isObserver()) return;
    if(audit(JSON.stringify(S)).error) return toast("Проверь данные перед созданием копии");
    try {
      if(!ww2Snapshot(true)) return toast("Не удалось записать копию. Проверь свободное место");
      actions.safety();toast("Копия создана на устройстве");
    } catch {toast("Не удалось подтвердить создание копии");}
  };
  actions.download=async()=>{
    if(!isObserver() && await wwConfirm("Файл содержит финансовые данные"+(S.passwords?.length?" и незашифрованные пароли":"")+". Сохрани его в защищённом месте.",{title:"Скачать локальную копию?",okText:"Скачать"})) exportJson();
  };
})();
