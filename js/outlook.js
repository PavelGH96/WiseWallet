/* Финансовый план. Все суммы после чтения состояния — целые копейки. */
(() => {
  "use strict";
  const F=WalletFinance, {cents,plus}=F;
  const {rub,line}=WalletPlan;
  const id=s=>document.getElementById(s);
  const fmt=d=>d.split("-").reverse().join(".");
  const title=ym=>MONTHS[+ym.slice(5,7)-1]+" "+ym.slice(0,4);
  const total=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);
  const tone=n=>n<0?"neg":n>0?"pos":"";
  const difference=n=>(n>0?"+":"")+rub(n);
  const scenarios=["Пессимистичный","Базовый","Оптимистичный"];
  const ranges=[30,90,180,365];
  const pages=["Прогноз","План и факт","Цели"];
  const monthNumber=ym=>Number(ym.slice(0,4))*12+Number(ym.slice(5,7));
  const monthNow=()=>todayStr().slice(0,7);
  function compute(length,percent=100) {
    const data=WalletPlan.forecast(length,percent);
    const plan=F.outlook(data);
    let cash=plan.cash, k=0;
    const days=[];
    for(let i=0;i<length;i++){
      const date=plus(data.today,i), start=cash, rows=[];
      let low=cash,income=0,expense=0;
      while(k<plan.rows.length && plan.rows[k].date===date){
        const row=plan.rows[k++];
        rows.push(row);
        cash=row.after; low=Math.min(low,cash);
        if(row.change>0) income+=row.change; else expense-=row.change;
      }
      days.push({date,start,rows,low,income,expense,end:cash});
    }
    return {days,cash,low:plan.low,gap:plan.gap,minIndex:days.findIndex(d=>d.low===plan.low),
      income:total(days,"income"),expense:total(days,"expense"),start:plan.cash};
  }

  // Собираем категории один раз. Для бюджета и шаблона одной категории
  // приоритет у бюджета. Платежи по кредитам разделяем по идентификатору.
  function report(ym) {
    const map=new Map(), limitIds=new Set(), loans=new Map();
    function row(key,name){
      if(!map.has(key)) map.set(key,{name,plan:0,actual:0,source:"Вне плана"});
      return map.get(key);
    }
    const category=cid=>row("cat:"+cid,cat(cid)?.name||"Без категории");
    const {exp,cr}=ww30Data(ym);
    for(const b of S.budgets||[]){
      if(cat(b.categoryId)?.type==="income") continue;
      const r=category(b.categoryId);
      const carry=b.mode==="carryover"?cents(b.limit)-cents(catSpentMonth(b.categoryId,ymShift(ym,-1))):0;
      r.plan=Math.max(0,cents(b.limit)+carry);r.source="Бюджет";
      limitIds.add(b.categoryId);
    }
    const recurring=new Map(S.recurring.map(r=>[r.id,r]));
    for(const item of exp){
      const cid=recurring.get(item.id)?.categoryId;
      if(limitIds.has(cid)) continue;
      const r=category(cid);
      r.plan+=cents(item.full);r.source="Регулярные";
    }
    if(!limitIds.has("c_credit")) for(const c of cr){
      const r=row("loan:"+c.id,c.name);
      r.plan=cents(c.full);r.source="Кредит";loans.set(c.id,r);
    }
    const today=todayStr();
    for(const t of S.transactions){
      if(t.type!=="expense" || t.transfer || t.date>today || !t.date.startsWith(ym+"-") || t.tags?.includes("корректировка")) continue;
      const loan=t.categoryId==="c_credit"?t.creditId || S.credits.find(c=>c.name===t.note)?.id:null;
      const r=loans.get(loan) || category(t.categoryId);
      r.actual+=cents(t.amount);
    }
    const rows=[...map.values()].filter(r=>r.plan || r.actual).sort((a,b)=>b.plan-a.plan||b.actual-a.actual);
    return {rows,plan:total(rows,"plan"),actual:total(rows,"actual"),extra:total(rows.filter(r=>!r.plan),"actual")};
  }
  function monthlyIncome(ym) {
    return S.recurring.filter(r=>r.type==="income" && !S.skipped?.[r.id+":"+ym])
      .reduce((n,r)=>n+cents(wwRecurIncomeAmount(r,ym)||0),0);
  }
  function targetCost(remaining,months) {
    return Math.ceil(Math.max(0,remaining)/months);
  }
  let state;
  function open(page=0){
    state={page,length:90,chosen:1,rates:[80,100,120],offset:0,ym:monthNow(),extra:0,
      goals:(S.goals||[]).filter(g=>+g.target>(+g.saved||0)).map(g=>({
        name:g.name,remaining:cents(g.target)-cents(g.saved||0),deadline:g.deadline,
        months:g.deadline?Math.max(1,monthNumber(g.deadline)-monthNumber(monthNow())+1):12,enabled:true
      })),custom:0,term:12};
    showModal('<div class="mhead"><h3>Финансовый план</h3><button class="x" aria-label="Закрыть" onclick="closeModal()">×</button></div><div class="wo wf"><nav class="wo-options" id="wo-nav"></nav><div id="wo-page"></div></div>',{wide:true});
    paint();
  }
  function options(host,names,selected,change){
    host.innerHTML=names.map((name,i)=>'<button type="button" aria-pressed="'+(i===selected)+'">'+name+'</button>').join("");
    [...host.children].forEach((el,i)=>el.onclick=()=>change(i));
  }
  function paint(){
    options(id("wo-nav"),pages,state.page,i=>{state.page=i;paint()});
    [forecast,comparison,goals][state.page]();
  }
  const stat=(label,n,cls="")=>'<div class="wo-stat"><small>'+label+'</small><b class="'+cls+'">'+rub(n)+'</b></div>';
  function forecast(){
    id("wo-page").innerHTML=`
      <div class="wo-options" id="wo-range"></div>
      <div id="wo-totals" class="wo-stats"></div>
      <div class="wo-split"><div>
        <div class="wo-chart" id="wo-chart"></div>
        <input aria-label="День прогноза" id="wo-slider" type="range" min="0" max="${state.length-1}" value="${state.offset}">
        <div class="wo-between"><small id="wo-from"></small><small id="wo-to"></small></div>
        <div id="wo-gap"></div>
      </div><div class="wo-day">
        <label class="wo-between">Расчёт на дату<input type="date" id="wo-date"></label>
        <div id="wo-events"></div></div></div>
      <h4>Сценарии дохода</h4>
      <div id="wo-compare"></div>
      <details id="wo-settings"><summary>Изменить сценарии</summary>
      <div class="wo-stats"><label>Снижение, %<input id="wo-less" inputmode="decimal" value="${100-state.rates[0]}"></label>
      <label>Рост, %<input id="wo-more" inputmode="decimal" value="${state.rates[2]-100}"></label>
      <button class="btn btn-ghost" id="wo-apply">Пересчитать</button></div></details>
      <small>Проценты применяются к плановым доходам с будущей датой. Записанные суммы не меняются. Переводы и незапланированные покупки исключены. Изменения действуют до закрытия окна.</small>`;
    options(id("wo-range"),ranges.map(n=>n+" дн."),ranges.indexOf(state.length),i=>{
      state.length=ranges[i];state.offset=Math.min(state.offset,state.length-1);forecast();
    });
    id("wo-apply").onclick=()=>{
      const values=["less","more"].map(s=>read(id("wo-"+s)));
      if(values.some(v=>!Number.isFinite(v)||v<0||v>100)) return toast("Укажите проценты от 0 до 100");
      state.rates=[100-values[0],100,100+values[1]]; recalc();
    };
    recalc();
  }
  function recalc(){
    const results=state.rates.map(p=>compute(state.length,p));
    function select(i){
      state.chosen=i;
      const result=results[i], days=result.days;
      id("wo-compare").innerHTML=results.map((r,j)=>`<button aria-pressed="${i===j}"><span>${scenarios[j]}<small>${+state.rates[j].toFixed(2)}% плана</small></span><span><small>На конец</small>${rub(r.cash)}</span><span class="${tone(r.low)}"><small>Минимум</small>${rub(r.low)}</span></button>`).join("");
      [...id("wo-compare").children].forEach((el,j)=>el.onclick=()=>select(j));
      id("wo-totals").innerHTML=stat("На конец · "+fmt(days.at(-1).date)+" · "+(+state.rates[i].toFixed(2))+"% плана доходов",result.cash,tone(result.cash))+stat("Поступления",result.income)+stat("Расходы",result.expense);
      id("wo-from").textContent=fmt(days[0].date);
      id("wo-to").textContent=fmt(days.at(-1).date);
      const date=id("wo-date"), slider=id("wo-slider");
      date.min=days[0].date;date.max=days.at(-1).date;
      id("wo-gap").innerHTML=`<button id="wo-low" class="${result.low<0?"neg":""}">Минимум · ${fmt(days[result.minIndex].date)} · ${rub(result.low)}</button>`+
        (result.gap?'<button id="wo-first" class="neg">Первая нехватка · '+fmt(result.gap.date)+' · '+rub(-result.gap.after)+'</button>':"")+
        '<small>График показывает остатки на конец дня. Минимум учитывает списания до поступлений в тот же день.</small>';
      const pick=chart(result);
      const focus=n=>{
        if(!days[n]) return;
        const d=days[n];
        state.offset=n;date.value=d.date;slider.value=n;pick(n);
        id("wo-events").innerHTML=line(n?"На начало дня":"На счетах сейчас",rub(d.start))+
          (d.rows.map(r=>line(esc(r.name)+"<small>"+esc(r.kind)+"</small>",difference(r.change),tone(r.change))).join("")||"<small>Плановых операций нет</small>")+
          line("Минимум за день",rub(d.low),d.low<0?"neg":"")+line("На конец дня",rub(d.end),tone(d.end));
      };
      slider.oninput=()=>focus(+slider.value);
      date.onchange=()=>{const n=days.findIndex(d=>d.date===date.value);focus(n<0?state.offset:n)};
      id("wo-low").onclick=()=>focus(result.minIndex);
      if(result.gap) id("wo-first").onclick=()=>focus(days.findIndex(d=>d.date===result.gap.date));
      id("wo-chart").onclick=e=>{
        const box=e.currentTarget.getBoundingClientRect();
        focus(Math.max(0,Math.min(days.length-1,Math.round((e.clientX-box.left)/box.width*days.length)-1)));
      };
      focus(state.offset);
    }
    select(state.chosen);
  }
  function chart(result){
    const values=[result.start,...result.days.map(d=>d.end)];
    const top=Math.max(...values),bottom=Math.min(...values);
    const padding=Math.max(100,(top-bottom)*0.12);
    const x=i=>i*600/(values.length-1);
    const y=n=>12+(top+padding-n)*190/(top-bottom+padding*2);
    const path=values.map((v,i)=>i?"H"+x(i)+"V"+y(v):"M0 "+y(v)).join(" ");
    const zero=Math.max(0,Math.min(214,y(0)));
    id("wo-chart").innerHTML=`<svg viewBox="0 0 600 214" preserveAspectRatio="none" role="img" aria-label="Остаток на конец каждого дня">
      <defs><linearGradient id="wo-fill" x2="0" y2="1"><stop stop-color="var(--green)" stop-opacity=".24"/><stop offset="1" stop-color="var(--green)" stop-opacity=".02"/></linearGradient></defs>
      ${[40,107,174].map(v=>'<path d="M0 '+v+'H600" stroke="var(--border)" stroke-dasharray="4 5"/>').join("")}
      <path d="${path} V214 H0 Z" fill="url(#wo-fill)"/>
      ${zero<214?'<rect y="'+zero+'" width="600" height="'+(214-zero)+'" fill="var(--red)" opacity=".10"/><path d="M0 '+zero+'H600" stroke="var(--red)" stroke-dasharray="5 4"/>':""}
      <path d="${path}" fill="none" stroke="var(--green)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      <path id="wo-guide" stroke="var(--text)" stroke-dasharray="4 3" opacity=".7"/>
      </svg><i id="wo-dot"></i><span class="wo-top">${rub(top)}</span><span class="wo-bottom">${rub(bottom)}</span>`;
    return n=>{
      id("wo-guide").setAttribute("d","M"+x(n+1)+" 0V214");
      id("wo-dot").style.left=x(n+1)/6+"%";
      id("wo-dot").style.top=y(values[n+1])/2.14+"%";
    };
  }
  function comparison(){
    const d=report(state.ym), rest=d.plan-d.actual;
    id("wo-page").innerHTML=`
      <div class="wo-between"><button class="btn btn-ghost" id="wo-prev" aria-label="Предыдущий месяц">‹</button>
      <input type="month" aria-label="Месяц отчёта" value="${state.ym}" id="wo-month">
      <button class="btn btn-ghost" id="wo-next" aria-label="Следующий месяц">›</button></div>
      <div class="wo-stats">${stat("План расходов",d.plan)+stat("Факт",d.actual)+stat(rest<0?"Сверх плана":"Остаток плана",Math.abs(rest),tone(rest))}</div>
      ${d.extra?line("Из них вне плана",rub(d.extra),"neg"):""}
      ${d.rows.map(r=>`<section class="wo-cost">
        <div class="wo-between"><b>${esc(r.name)}</b><strong class="${tone(r.plan-r.actual)}">${r.actual>r.plan?"Сверх плана ":"Осталось "}${rub(Math.abs(r.plan-r.actual))}</strong></div>
        <div class="wo-meter"><i style="width:${r.plan?Math.min(100,r.actual/r.plan*100):100}%;background:var(--${r.actual>r.plan?"red":"green"})"></i></div>
        <div class="wo-between"><small>${r.source} · ${rub(r.plan)}</small><small>Факт · ${rub(r.actual)}</small></div>
      </section>`).join("")||'<p class="sub">Нет платежей за этот месяц</p>'}
      <small>Факт включает расходы по выбранному месяцу до сегодняшней даты. Переводы и корректировки исключены. Бюджет категории заменяет её регулярную сумму. Для прошлых месяцев применяются текущие шаблоны и лимиты.</small>`;
    const change=ym=>{if(/^\d{4}-(0[1-9]|1[012])$/.test(ym)) state.ym=ym; comparison()};
    id("wo-prev").onclick=()=>change(ymShift(state.ym,-1));
    id("wo-next").onclick=()=>change(ymShift(state.ym,1));
    id("wo-month").onchange=e=>change(e.target.value);
  }
  function read(el){
    const v=el.value.trim().replace(/\s/g,"").replace(",",".");
    return /^\d+(\.\d{1,2})?$/.test(v) && Number.isSafeInteger(cents(v)) ? Number(v):NaN;
  }
  const input=(key,name,value,mode="decimal")=>'<label>'+name+'<input id="wo-'+key+'" inputmode="'+mode+'" value="'+value+'"></label>';
  function goals(){
    const ym=monthNow(), cost=report(ym).plan, income=monthlyIncome(ym);
    id("wo-page").innerHTML=`<h4>Какой доход нужен в месяц</h4>
      <div id="wo-answer" aria-live="polite"></div>
      <p class="sub">Расчёт по плану на ${esc(title(ym))}. Накопления начинаются в текущем месяце. Срок включает месяц цели.</p>
      ${state.goals.map((g,i)=>`<section class="wo-cost">
        <label class="wo-check"><input type="checkbox" id="wo-goal-${i}" ${g.enabled?"checked":""}>${esc(g.name)}</label>
        <small>Осталось ${rub(g.remaining)} · ${g.deadline?(g.deadline<todayStr()?"Срок прошёл · ":"До ")+fmt(g.deadline):"Без срока"}</small>
        <div class="wo-fields">${input("term-"+i,"Месяцев",g.months,"numeric")}<b id="wo-save-${i}"></b></div></section>`).join("")}
      <h4>${state.goals.length?"Дополнительная цель":"Рассчитать новую цель"}</h4>
      <div class="wo-fields">${input("custom","Нужно накопить, ₽",state.custom)}${input("term","Месяцев",state.term,"numeric")}</div>
      ${input("extra","Прочие расходы сверх плана в месяц, ₽",state.extra)}
      <small>Расчёт предполагает равные взносы и неизменные расходы. Не учитывает проценты по вкладам. Суммы и сроки здесь не меняют сохранённые цели.</small>`;
    function update(){
      let savings=0,invalid=false;
      const validTerm=n=>Number.isInteger(n) && n>=1 && n<=1200;
      state.goals.forEach((g,i)=>{
        g.enabled=id("wo-goal-"+i).checked;
        const el=id("wo-term-"+i);el.disabled=!g.enabled;
        const n=read(el);
        if(validTerm(n)) g.months=n; else if(g.enabled) invalid=true;
        const contribution=g.enabled?targetCost(g.remaining,g.months):0;
        savings+=contribution;
        id("wo-save-"+i).textContent=rub(contribution)+" / мес.";
      });
      const optionalAmount=el=>el.value.trim()?read(el):0;
      const amount=optionalAmount(id("wo-custom")),term=read(id("wo-term")),extra=optionalAmount(id("wo-extra"));
      if(invalid || !validTerm(term) || !Number.isFinite(extra+amount)){
        id("wo-answer").textContent="Укажите суммы от нуля и сроки от 1 до 1200 целых месяцев.";return;
      }
      Object.assign(state,{custom:amount,term,extra});
      savings+=targetCost(cents(amount),term);
      const need=cost+cents(extra)+savings, left=income-need;
      id("wo-answer").innerHTML=stat("Необходимый доход в месяц",need)+
        line("Расходы по плану",rub(cost))+line("Сверх плана",rub(cents(extra)))+line("Взносы на цели",rub(savings))+
        line("План доходов",rub(income))+line(left<0?"Нужно дополнительно":"Свободно после взносов",rub(Math.abs(left)),tone(left));
    }
    id("wo-page").querySelectorAll("input").forEach(el=>el.oninput=update);
    update();
  }
  window.WalletOutlook={open,compute,report,targetCost};
})();
