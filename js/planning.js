(() => {
  "use strict";
  const F = WalletFinance;
  const rub = n => money(n / 100);
  const dateText = d => d.split("-").reverse().join(".");
  const id = key => document.getElementById(key);
  const opts = () => S.settings.planning || {};
  const button = (label, action) => `<button type="button" class="btn btn-ghost btn-sm" data-plan="${action}">${label}</button>`;
  const line = (label, value, cls="") => `<div class="wf-line"><span>${label}</span><strong class="${cls}">${value}</strong></div>`;
  const field = (key, label, value, placeholder="0") => `<label class="fg">${label}<input id="wf-${key}" inputmode="decimal" value="${esc(String(value ?? ""))}" placeholder="${placeholder}"></label>`;
  const read = key => Number(id("wf-"+key).value.trim().replace(/\s/g,"").replace(",","."));
  const valid = n => Number.isFinite(n) && n >= 0 && Number.isSafeInteger(Math.round(n*100));
  const actions = {};
  const features = {limit:"Лимит на день и неделю", gap:"Предупреждения о нехватке", cushion:"Подушка безопасности", buy:"Проверка покупки"};
  function modal(title, body) {
    showModal(`<div class="mhead"><h3>${title}</h3><button class="x" aria-label="Закрыть" onclick="closeModal()">×</button></div><div class="wf">${body}</div>`);
  }

  function forecast(length=90, percent=100) {
    const today = todayStr(), month = today.slice(0,7), end = F.plus(today,length-1);
    const events = [], active = new Set(S.accounts.filter(a=>accVisibleFor(a,month)).map(a=>a.id));
    const add = (date, name, amount, kind) => {
      if (date <= end && amount) events.push({date:date < today ? today : date, name, amount, kind});
    };
    let spent = 0, received = 0;
    for (const t of S.transactions) {
      if (t.transfer || !active.has(t.accountId)) continue;
      if (t.type==="income" && t.date<=today && t.date.slice(0,7)===month) received += F.cents(t.amount);
      if (t.date === today && t.type === "expense") spent += +t.amount;
      if (t.date > today) add(t.date, t.note || cat(t.categoryId)?.name || "Операция", t.type === "expense" ? -t.amount : +t.amount, "записано");
    }
    const index = ledgerIndex(S.transactions,month,end.slice(0,7));
    for (let ym = month; ym <= end.slice(0,7); ym = ymShift(ym,1)) {
      const due = ww30Data(ym,index);
      for (const r of [...due.exp, ...due.cr]) {
        if (r.paid) continue;
        const loan = r.kind === "credit" && S.credits.find(c=>c.id===r.id);
        if (loan && loan.end && loan.end.slice(0,7)<ym) continue;
        add(r.date, r.name, -Math.max(0,r.full-r.posted), r.date<today?"просрочено":"платёж");
      }
      for (const r of S.recurring) {
        if (r.type !== "income" || S.skipped?.[r.id+":"+ym]) continue;
        const date = ym+"-"+String(Math.min(+r.day||1,ww316DimOf(ym))).padStart(2,"0");
        const amount = Math.round(F.cents(wwRecurIncomeAmount(r,ym))*percent/100)/100;
        // Просроченное поступление не считаем деньгами в наличии.
        if (date > today && amount > 0) add(date,wwPlanExtra(r,ym) ? r.name+" + "+(cat(r.planExtra)?.name||"") : r.name,Math.max(0,amount-wwRecurEffectivePosted(r,ym,index)),"ожидается");
      }
    }
    const income = events.filter(e=>e.amount>0).sort((a,b)=>a.date.localeCompare(b.date))[0];
    const until = income?.date || ymShift(month,1)+"-01";
    return {today, end, received, balance:balance(today), events, spent, until, income, reserve:+opts().reserve||0};
  }

  function timeline(data, plan) {
    return `<p class="sub">С ${dateText(data.today)} по ${dateText(data.end)}. В один день сначала учитываются списания. Включены записанные будущие операции и остатки плановых платежей. Повседневные покупки не прогнозируются.</p>` +
      line("На счетах сейчас",money(data.balance)) +
      (plan.rows.map(r=>line(`<small>${dateText(r.date)} · ${r.kind}</small>${esc(r.name)}`,
        `<small class="${r.change<0?"neg":"pos"}">${r.change>0?"+":""}${rub(r.change)}</small>${rub(r.after)}`,r.after<0?"neg":"")).join("") ||
        '<p class="sub">На ближайшие 90 дней событий нет. Добавьте плановые платежи в «Доходы и расходы».</p>');
  }
  actions.outlook = () => WalletOutlook.open();
  actions.calendar = () => {
    const d = forecast();
    modal("Движение денег · 90 дней",timeline(d,F.outlook(d)));
  };
  actions.buy = () => {
    const d = forecast(), base = F.outlook(d);
    modal("Могу ли я это купить?",field("price","Цена покупки, ₽","")+'<div id="wf-result" aria-live="polite"></div><p class="sub">Сценарий на 90 дней. Учитывается указанный резерв. Операция не создаётся.</p>');
    id("wf-price").oninput = () => {
      const price = read("price");
      if (!valid(price) || !F.cents(price)) { id("wf-result").textContent="Введите сумму от 0,01 ₽"; return; }
      const p = F.outlook({...d,purchase:price});
      id("wf-result").innerHTML = `<p class="${p.low<F.cents(d.reserve)?"neg":"pos"}">${p.gap?"Не хватит денег "+dateText(p.gap.date):p.low<F.cents(d.reserve)?"Покупка затронет резерв":"По плану платежи и резерв обеспечены"}</p>` +
        line("После покупки",rub(p.cash))+line("Минимальный остаток",rub(p.low))+line("На сегодня до покупки",rub(base.left))+line("На сегодня после",rub(p.left));
    };
    id("wf-price").focus();
  };
  actions.configure = () => {
    const o = opts();
    modal("Финансовый план", Object.entries(features).map(([k,label])=>`<label class="wf-switch"><input type="checkbox" id="wf-${k}" ${o[k]===false?"":"checked"}>${label}</label>`).join("")+
      field("reserve","Неприкосновенный остаток на счетах, ₽",o.reserve)+
      field("savings","Накопления для подушки, ₽",o.savings)+field("essential","Необходимые расходы в месяц, ₽",o.essential)+
      field("months","Цель в месяцах",o.months||6)+
      '<p class="sub">Накопления задаются вручную. Если они входят в баланс счетов, включите их в неприкосновенный остаток.</p><button class="btn btn-primary" data-plan="store">Сохранить</button>');
  };
  actions.store = () => {
    if (isObserver()) return;
    const o = {};
    for (const k of Object.keys(features)) o[k]=id("wf-"+k).checked;
    for (const k of ["reserve","savings","essential","months"]) {
      const n = read(k);
      if (!valid(n) || (k==="months" && (!Number.isInteger(n)||n<1||n>120))) { toast("Проверьте сумму и срок от 1 до 120 месяцев"); return; }
      o[k]=F.cents(n)/100;
    }
    S.settings.planning=o;
    save(); closeModal(); refresh();
  };
  actions.statements=()=>WalletStatements.open();
  actions.free=()=>{
    const ym=ww316Ym(), day=ww318AsOfDate(), f=ww318Free(), data=ww30Data(ym);
    const accounts=S.accounts.filter(a=>accVisibleFor(a,ym));
    const unpaid=[...data.exp,...data.cr].filter(r=>!r.paid && r.full>r.posted)
      .sort((a,b)=>a.date.localeCompare(b.date));
    modal("Свободные деньги",`<div class="wf-title"><div><small>На ${dateText(day)}</small><b class="${f.free<0?"neg":"pos"}">${money(f.free)}</b></div></div>
      ${line("На счетах",money(f.total))}${line("Осталось оплатить",money(-f.due))}
      <p class="sub">Из остатка на счетах вычтены открытые платежи за ${MONTHS[+ym.slice(5)-1]} ${ym.slice(0,4)}. Будущие доходы не прибавляем, резерв здесь не вычитаем.</p>
      <h4>Остатки по счетам</h4>
      ${accounts.map(a=>line(esc(a.name),money(accBalanceAsOf(a.id,day)))).join("")||"Нет счетов"}
      <h4>Осталось оплатить · ${money(f.due)}</h4>
      ${unpaid.map(r=>line(esc(r.name)+'<small>'+dateText(r.date)+(r.posted?' · оплачено '+money(r.posted)+' из '+money(r.full):'')+'</small>',money(r.full-r.posted))).join("")||"Все платежи закрыты"}
      <div class="wf-actions">${button("Периоды выписок","statements")}${button("Прогноз","outlook")}</div>`);
  };
  function dashboard() {
    if (!id("ww318-hero").firstChild) ww318Hero();
    const o = opts(), host=id("wf-dash");
    host.hidden = ww316Ym() !== todayStr().slice(0,7) || !Object.keys(features).some(k=>o[k]!==false);
    if (host.hidden) return;
    const d = forecast(), p = F.outlook(d);
    const horizon = d.income ? "До поступления "+dateText(d.until)+" · "+p.days+" дн." : "До конца месяца · доход не указан";
    let html = "";
    if (o.limit !== false) html += `<div class="wf-title"><div><small>Осталось на сегодня</small><b>${rub(p.left)}</b></div>${button("Настроить","configure")}</div>
      ${line("На ближайшие 7 дней",rub(p.week))}
      <details><summary>${horizon}</summary>${line("Доступно на "+p.days+" дн.",rub(p.pool))}${line("Резерв",money(d.reserve))}${line("Лимит на день",rub(p.limit))}${line("Уже потрачено",rub(p.used))}
      <p class="sub">К доступному остатку до поступления прибавляем расходы за сегодня, делим на число дней и вычитаем уже потраченное. Лимит на 7 дней включает сегодня и ограничен доступным остатком до пополнения. Если доход поступит раньше, пересчитаем лимит после зачисления. Переводы не учитываем.</p></details>`;
    if (o.gap !== false) {
      const current = p.rows.filter(r=>r.date.slice(0,7)===d.today.slice(0,7));
      const incoming = rows=>rows.reduce((n,r)=>n+Math.max(0,r.change),0);
      const closing = current.length ? current[current.length-1].after : p.cash;
      html += `<details open><summary>Этот месяц</summary>
        ${line("Уже получено",rub(d.received),"pos")}
        ${line("Ожидается до конца месяца",rub(incoming(current)))}
        ${line("Осталось выплатить",rub(p.cash+incoming(current)-closing))}
        ${line("Прогноз на конец месяца",rub(closing))}</details>
        <details><summary>Прогноз на 90 дней · до ${dateText(d.end)}</summary>
        ${line("Ожидаемые поступления",rub(incoming(p.rows)))}
        ${line("Минимальный остаток",rub(p.low))}
        <p class="sub">Сначала учитываем списания, затем поступления за тот же день. Покупки вне плана не включены.</p></details>`;
      if (d.income) html += line("Ближайшее поступление · "+dateText(d.until),money(d.income.amount),"pos");
      if (p.gap) html += `<div class="${d.income?"wf-alert":"sub"}"><strong>${d.income?"Первая нехватка":"Без будущих доходов не хватит"} ${rub(-p.gap.after)} · ${dateText(p.gap.date)}</strong><div>${esc(p.gap.name)}</div><small>За 90 дней максимальная нехватка составит ${rub(-p.low)}. ${d.income?"":"Укажите поступления в разделе «Доходы»."}</small></div>`;
    }
    if (o.cushion !== false) {
      const target = o.essential * (o.months||6);
      html += target ? `<details><summary>Подушка · ${(o.savings/o.essential).toFixed(1).replace(".",",")} из ${o.months} мес.</summary><progress max="${target}" value="${o.savings}"></progress>${line("Накоплено",money(o.savings))}${line("До цели",money(Math.max(0,target-o.savings)))}</details>` : button("Настроить подушку","configure");
    }
    if (!html && o.buy===false) {host.hidden=true;return;}
    host.innerHTML = html + '<div class="wf-actions">'+button("Выписки","statements")+button("Прогноз","outlook")+button("Календарь","calendar")+button("Семья","family")+(o.buy!==false?button("Проверить покупку","buy"):"")+'</div>';
  }
  const screens = {dashboard, calendar:()=>{id("wf-cal").innerHTML='<div class="wf-actions">'+button("Прогноз до года","outlook")+button("Движение денег на 90 дней","calendar")+"</div>";},
    settings:()=>{id("wf-settings").innerHTML=button("Лимит, резерв и блоки дашборда","configure");}};
  function analytics() {
    const range = ww26RangeFor(ww26Period()), today=todayStr();
    const to = range.to && range.to<today ? range.to : today;
    const host = id("wf-analysis");
    if (range.from && range.from>to) { host.textContent="За этот период ещё нет фактических расходов."; return; }
    const stats = F.insights(S.transactions,range.from,to);
    const change = (a,b)=> {
      const diff = a-b;
      if (!stats.prev) return "";
      if (!b) return a ? "В прошлом периоде расходов не было" : "Без изменений";
      return (diff>0?"+":"")+rub(diff)+" · "+(diff>0?"+":"")+(100*diff/b).toFixed(1).replace(".",",")+"%";
    };
    const delta = stats.expense-stats.prior;
    host.innerHTML = `<h2>Что изменилось в расходах</h2><p class="sub">${range.from ? dateText(range.from)+" — "+dateText(to)+" · сравнение с "+dateText(stats.prev)+" — "+dateText(F.plus(range.from,-1)) : "Весь период по "+dateText(to)}</p>`+
      line("Расходы",rub(stats.expense)+"<small>"+change(stats.expense,stats.prior)+"</small>",stats.prev&&delta>0?"neg":"")+
      line("Доходы минус расходы",rub(stats.income-stats.expense)+(stats.income?"<small>"+Math.round(100*(stats.income-stats.expense)/stats.income)+"% от доходов</small>":""))+
      (stats.rows.length ? stats.rows.map(r=>`<details><summary>${esc(cat(r.key)?.name||"Без категории")} · ${rub(r.current)}<small>${change(r.current,r.previous)}</small><span class="wf-bar" style="width:${100*r.current/(stats.expense||1)}%"></span></summary>
        ${stats.prev?line("В прошлом периоде",rub(r.previous)):""}
        <div class="wf-items"></div></details>`).join("") : '<p class="sub">Нет расходов за выбранные даты.</p>');
    host.querySelectorAll("details").forEach((details,i)=>{
      details.ontoggle=()=>{
        if (!details.open) return;
        details.ontoggle=null;
        const rows=stats.rows[i].items.sort((a,b)=>b.amount-a.amount);
        details.querySelector(".wf-items").innerHTML=rows.map(t=>line(esc(t.note || ww80WhoseName(t.whose) || "Расход")+"<small>"+dateText(t.date)+"</small>",money(t.amount))).join("");
      };
    });
  }
  screens.analytics=()=>{analytics();family();};
  screens.credits = () => {
    id("wf-credit").innerHTML='<div class="wf-actions">'+button("Долги и дата погашения","debts")+button("Сравнить досрочное погашение","loans")+"</div>";
  };
  actions.loans = () => {
    const ym = todayStr().slice(0,7);
    const loans=S.credits.filter(c=>c.status==="active" && +c.balance>0 && (!c.start || c.start.slice(0,7)<=ym));
    if (!loans.length) return modal("Погашение кредитов","Нет активных кредитов с остатком долга.");
    modal("Погашение кредитов",line("Остаток долга",rub(F.sum(loans,c=>F.cents(c.balance))))+
      field("extra","Доплата каждый месяц, ₽",0)+'<div id="wf-strategies" aria-live="polite"></div><p class="sub">Оценка со следующего месяца по текущему остатку, ставке и платежу. Проценты начисляются ежемесячно. Комиссии и изменение ставки не учтены. Льготный платёж учитывается без доплаты по этому кредиту. В обоих вариантах освободившиеся платежи идут на другие кредиты. Данные не меняются.</p>');
    function compare() {
      const extra=read("extra"), target=id("wf-strategies");
      if (!valid(extra)) { target.textContent="Проверьте сумму"; return; }
      const basic=F.payoff(loans,0,ym,"regular");
      target.innerHTML=[["regular","По графику"],["rate","Сначала высокая ставка"],["small","Сначала малый долг"]].map(([mode,title])=>{
        const r=mode==="regular"?basic:F.payoff(loans,extra,ym,mode);
        if (r.never) return line(title,"Не погашается за 50 лет");
        const saved=basic.interest-r.interest;
        return `<details ${mode==="regular"?"":"open"}><summary>${title} · ${r.months} мес.</summary>`+
          line("Проценты",rub(r.interest))+
          (mode!=="regular" && !basic.never ? line(saved>=0?"Экономия":"Дополнительные проценты",rub(Math.abs(saved)),saved>=0?"pos":"neg"):"")+
          (r.first?line("Первая доплата · "+r.first.ym,esc(r.first.name)+" · "+rub(r.first.amount)):"")+
          r.closed.map(c=>line(esc(c.name),c.ym)).join("")+"</details>";
      }).join("");
    }
    id("wf-extra").oninput=compare;
    compare();
  };
  let limitsMonth;
  const familyLimits = familyMonth => S.settings["familyLimits_"+familyMonth] || {};
  function family() {
    const familyMonth=periodAnchorYm();
    const data=F.household(S.transactions,familyMonth,todayStr(),WW80_WHOSE,familyLimits(familyMonth));
    function bar(name,amount,limit) {
      const remaining=limit-amount;
      return line(esc(name),rub(amount)+(limit ? " / "+rub(limit)+`<small>${remaining<0?"Сверх лимита ":"Осталось "}${rub(Math.abs(remaining))}</small>` : ""),limit&&remaining<0?"neg":"")+
        (limit ? `<progress aria-label="${esc(name)}" class="${remaining<0?"wf-over":""}" value="${Math.min(amount,limit)}" max="${limit}"></progress>`:"");
    }
    id("wf-family").innerHTML=`<div class="wf-title"><h2>Семейный бюджет</h2>${button("Лимиты","limits")}</div>
      <div class="wf-month">${button("Назад","prevFamily")}<strong>${MONTHS[+familyMonth.slice(5)-1]} ${familyMonth.slice(0,4)}</strong>${button("Вперёд","nextFamily")}</div>`+
      bar("Все расходы",data.expense,data.limit)+data.rows.map(r=>bar(r.name,r.amount,r.limit)).join("")+
      '<div class="wf-actions">'+button("По членам семьи","members")+'</div>'+
      '<p class="sub">Все расходы за календарный месяц по сегодняшний день, без переводов. «Семья» — совместные траты. Личные лимиты не прибавляются к общему.</p>';
  }
  const moveFamily=delta=>ww26SetPeriod({type:"month",anchor:ymShift(periodAnchorYm(),delta)});
  actions.prevFamily=()=>moveFamily(-1);
  actions.nextFamily=()=>moveFamily(1);
  actions.limits=()=>{
    if (isObserver()) return;
    limitsMonth=periodAnchorYm();
    const limits=familyLimits(limitsMonth);
    modal("Лимиты · "+limitsMonth,field("total","Общий бюджет, ₽",limits.total)+
      WW80_WHOSE.map(w=>field("person-"+w.id,w.name+", ₽",limits[w.id])).join("")+
      '<p class="sub">Пустое поле или ноль снимает лимит на выбранный месяц.</p><button class="btn btn-primary" data-plan="saveLimits">Сохранить</button>');
  };
  actions.saveLimits=()=>{
    if (isObserver()) return;
    const limits={};
    for (const key of ["total",...WW80_WHOSE.map(w=>w.id)]) {
      const n=read(key==="total"?key:"person-"+key);
      if (!valid(n)) {toast("Проверьте сумму лимита");return;}
      limits[key]=F.cents(n)/100;
    }
    S.settings["familyLimits_"+limitsMonth]=limits;
    save();closeModal();family();
  };
  actions.family=()=>{nav("analytics"); requestAnimationFrame(()=>id("wf-family").scrollIntoView({block:"center"}));};
  function refresh() { screens[activePage()]?.(); }
  document.addEventListener("click", e=>{
    const action = e.target.closest("[data-plan]")?.dataset.plan;
    if (Object.hasOwn(actions,action)) actions[action]();
  });
  document.addEventListener("DOMContentLoaded",refresh);
  document.addEventListener("visibilitychange",()=>{ if (!document.hidden) refresh(); });
  window.WalletPlan = {refresh,forecast,actions,screens,button,line,modal,field,read,valid,rub};
})();
