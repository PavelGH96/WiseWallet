/* Финансовый помощник. Сценарии считают в копейках, записи не изменяют. */
const WalletAdvisor=(()=>{
  "use strict";
  const {cents,plus,day,sum,outlook,payoff}=WalletFinance;
  const {actions,button,modal,field,read,valid,line,rub,forecast}=WalletPlan;
  const id=k=>document.getElementById(k);
  const ymNow=()=>todayStr().slice(0,7);
  const label=ym=>MONTHS[+ym.slice(5,7)-1]+" "+ym.slice(0,4);
  const date=d=>d.split("-").reverse().join(".");
  const fmt=n=>n.toLocaleString("ru-RU",{maximumFractionDigits:1});
  const stat=(name,value)=>'<div class="wo-stat"><small>'+name+'</small><b>'+value+'</b></div>';
  const grid=(...content)=>'<div class="wo-stats">'+content.join("")+'</div>';
  const foot=text=>'<p class="sub">'+text+'</p>';
  const flag=n=>n<0?"neg":"pos";
  const pane=(title,body)=>modal(title,'<div class="wo rp wa">'+body+'</div>');
  const loans=()=>S.credits.filter(c=>c.status==="active" && cents(c.balance)>0 && (!c.start||c.start<=todayStr()));
  const debt=()=>sum(loans(),c=>cents(c.balance));
  const options=()=>S.settings.planning||{};
  const dateKey=(r,ym)=>"expectedDate_"+r.id+"_"+ym;
  const incomes=()=>S.recurring.filter(r=>r.type==="income");
  const actual=t=>!t.transfer && !t.tags?.includes("корректировка") && t.date<=todayStr();
  function calendar(from,to,percent=100,ledger){
    const first=ymShift(from,-2), list=[];
    const index=ledger||ledgerIndex(S.transactions,first,to);
    const used=new Map();
    for(let ym=first;ym<=to;ym=ymShift(ym,1)){
      for(const r of incomes()){
        if(S.skipped?.[r.id+":"+ym]) continue;
        const key=dateKey(r,ym),original=ym+"-"+String(Math.min(Math.max(+r.day||1,1),ww316DimOf(ym))).padStart(2,"0");
        const move=S.settings[key];
        const target=move?.date;
        if(ym<ymNow()&&!target&&!wwHasPlan(r,ym)&&!Object.hasOwn(S.recurIncomeAmt||{},r.id+":"+ym)) continue;
        const date=target && WalletStatements.valid(target) && target>=original && target<=plus(original,56)?target:original;
        const amount=Math.round(cents(wwRecurIncomeAmount(r,ym))*percent/100);
        if(amount<=0) continue;
        const dest=date.slice(0,7);
        const extra=wwPlanExtra(r,ym);
        list.push({ym,original,date,key,id:r.id,categoryId:r.categoryId,amount,dest,
          name:extra?r.name+" + "+(cat(r.planExtra)?.name||""):r.name,
          carried:dest!==ym?Math.min(amount,Math.max(0,+move.covered||0)):0,
          extra:extra?r.planExtra:null,explicit:cents(S.posted?.[r.id+":"+ym])});
      }
    }
    // Каждый рубль факта можно распределить только один раз.
    const consume=(month,category,n)=>{const k=month+":"+category;used.set(k,(used.get(k)||0)+n);};
    for(const r of list){
      r.covered=Math.min(r.amount,Math.max(r.carried,r.explicit));
      consume(r.ym,r.categoryId,r.covered);
    }
    for(const r of list.sort((a,b)=>a.date.localeCompare(b.date))){
      for(const categoryId of [r.categoryId,r.extra]){
        if(!categoryId) continue;
        const available=cents(index.category({type:"income",categoryId},r.dest))-(used.get(r.dest+":"+categoryId)||0);
        const part=Math.max(0,Math.min(available,r.amount-r.covered));
        r.covered+=part;consume(r.dest,categoryId,part);
      }
      r.remaining=r.amount-r.covered;
    }
    return list.filter(r=>r.dest>=from && r.dest<=to);
  }
  actions.paydates=()=>paydates(ymNow());
  function paydates(ym){
    const rows=calendar(ym,ym),today=todayStr();
    const recorded=S.transactions.filter(t=>!t.transfer&&t.type==="income"&&t.date.startsWith(ym+"-")&&!t.tags?.includes("корректировка"));
    pane("Календарь доходов",`<div class="wf-month"><button class="btn btn-ghost" id="wa-prev">Назад</button><b>${label(ym)}</b><button class="btn btn-ghost" id="wa-next">Вперёд</button></div>
      ${grid(stat("План на месяц",rub(sum(rows,r=>r.amount-r.carried))),stat("Получено",rub(sum(recorded.filter(actual),t=>cents(t.amount)))),stat("Не отражено",rub(sum(rows,r=>r.remaining))))}
      ${rows.map((r,i)=>`<section class="wo-cost">${line(esc(r.name)+"<small>"+date(r.date)+(r.original!==r.date?" · перенесено с "+date(r.original):"")+"</small>",rub(r.amount-r.carried))}
      ${line(!r.remaining?"Учтено в записях":r.date<today?"Задержка · "+(day(today)-day(r.date))+" дн.":r.date===today?"Сегодня":"Ожидается",rub(r.remaining||r.amount-r.carried),r.remaining&&r.date<today?"neg":"")}
      ${!isObserver()&&r.remaining?`<div class="wo-between"><input type="date" aria-label="Ожидаемая дата" min="${r.original}" max="${plus(r.original,56)}" value="${r.date}" id="wa-when-${i}"><button class="btn btn-ghost btn-sm" data-move="${i}">Перенести</button></div>`:""}</section>`).join("")||foot("Нет плана. Задай сумму и месяц начала для регулярного дохода.")}
      <h4>Записанные поступления</h4>
      ${recorded.sort((a,b)=>a.date.localeCompare(b.date)).map(t=>line(date(t.date)+" · "+esc(t.note||cat(t.categoryId)?.name||"Доход")+(t.date>today?" · будущее":""),rub(cents(t.amount)))).join("")||"Пока нет"}
      ${foot("План сопоставляется по категории и месяцу. Будущие записи учтены в плане отдельно от полученных денег. Перенос до 56 дней меняет дату для прогноза. Чтобы отменить его, выбери исходную дату. Просроченный остаток попадёт в прогноз только после переноса на будущую дату.")}`);
    id("wa-prev").onclick=()=>paydates(ymShift(ym,-1));
    id("wa-next").onclick=()=>paydates(ymShift(ym,1));
    document.querySelectorAll("#modal [data-move]").forEach(b=>b.onclick=()=>{
      if(isObserver()) return;
      const i=b.dataset.move,r=rows[i],d=id("wa-when-"+i).value;
      if(!WalletStatements.valid(d)||d<r.original||d>plus(r.original,56)) return toast("Выбери дату в пределах 56 дней от исходной");
      S.settings[r.key]=d===r.original?null:{date:d,covered:r.dest===r.ym?r.covered:r.carried};
      save();WalletPlan.refresh();paydates(d.slice(0,7));
    });
  }
  function patterns(){
    const groups=new Map(), first=plus(todayStr(),-365);
    for(const t of S.transactions){
      if(!actual(t)||t.type!=="expense"||t.date<first||t.creditId||t.categoryId==="c_credit") continue;
      const name=WalletReview.merchant(t.note);
      if(!name) continue;
      if(!groups.has(name)) groups.set(name,[]);
      groups.get(name).push(t);
    }
    const result=[];
    for(const [name,items] of groups){
      if(items.length<3) continue;
      items.sort((a,b)=>a.date.localeCompare(b.date));
      const last=items.slice(-3),gaps=last.slice(1).map((t,i)=>day(t.date)-day(last[i].date));
      const cycle=[[7,1],[30,4],[91,7]].find(([n,tol])=>gaps.every(g=>Math.abs(g-n)<=tol));
      if(!cycle) continue;
      const recent=items.at(-1),price=cents(recent.amount),baseline=cents(items.at(-3).amount);
      if(!baseline) continue;
      const next=cycle[0]===30?ymShift(recent.date.slice(0,7),1):null;
      const expected=next?next+"-"+String(Math.min(ww316DimOf(next),Math.max(...last.map(t=>+t.date.slice(8))))).padStart(2,"0"):plus(recent.date,cycle[0]);
      result.push({name,items,cycle:cycle[0],expected,price,baseline,delta:price-baseline,
        active:day(todayStr())-day(expected)<=cycle[1]});
    }
    return result.sort((a,b)=>Number(b.active)-Number(a.active)||a.expected.localeCompare(b.expected));
  }
  function recurringChanges(){
    const last=ymShift(ymNow(),-1), prev=ymShift(last,-1);
    const totals=new Map(S.recurring.filter(r=>r.type==="expense"&&r.categoryId&&r.categoryId!=="c_credit").map(r=>[r.categoryId,[0,0]]));
    for(const t of S.transactions){
      const amounts=totals.get(t.categoryId);
      if(!amounts||t.type!=="expense"||t.creditId||!actual(t)) continue;
      const ym=t.date.slice(0,7);
      if(ym===prev||ym===last) amounts[ym===prev?0:1]+=cents(t.amount);
    }
    const rows=[...totals].filter(([,v])=>v[0]&&v[1]).sort((a,b)=>(b[1][1]-b[1][0])-(a[1][1]-a[1][0]));
    if(!rows.length) return "";
    return "<h4>Категории регулярных расходов</h4>"+foot(label(prev)+" → "+label(last)+". Все списания в этих категориях за два полных месяца, включая разовые покупки.")+
      rows.map(([k,[a,b]])=>line(esc(cat(k)?.name||"Без категории")+"<br>"+rub(a)+" → "+rub(b),(b>a?"+":"")+rub(b-a)+" · "+fmt(100*(b-a)/a)+"%",b>a?"neg":"")).join("");
  }
  actions.patterns=()=>{
    const rows=patterns(),active=rows.filter(r=>r.active);
    const monthly=sum(active,r=>Math.round(r.price*({7:52,30:12,91:4}[r.cycle])/12));
    pane("Подписки и цены",grid(stat("Оценка за месяц",rub(monthly)),stat("Повторяются",active.length),stat("Стали дороже",active.filter(r=>r.delta>0).length))+
      foot("За год ищем три последних списания у одного продавца с похожим интервалом. Это могут быть обычные покупки. Сравниваем суммы списаний, количество товаров неизвестно. В план ничего не добавляется.")+
      (rows.map(r=>`<details class="rp-detail"><summary>${esc(r.name)} · ${rub(r.price)} · ${({7:"еженедельно",30:"ежемесячно",91:"ежеквартально"})[r.cycle]}</summary>
       ${line(r.active?"Следующая дата, оценка":"Повтор не найден после",date(r.expected))}
       ${line("Изменение за три списания",(r.delta>0?"+":"")+rub(r.delta)+" · "+fmt(100*r.delta/r.baseline)+"%",r.delta>0?"neg":"")}
       ${r.items.slice().reverse().map(t=>line(date(t.date)+" · "+esc(cat(t.categoryId)?.name||"Без категории"),money(t.amount))).join("")}</details>`).join("")||foot("Повторяющихся списаний пока не найдено."))+recurringChanges());
  };
  function accumulate(start,contribution,rate,n){
    let value=start;
    for(let i=0;i<n;i++) value+=Math.round(value*rate/1200)+contribution;
    return value;
  }
  function bind(keys,calc,container="wa-result"){
    const out=id(container);
    function run(){
      const values=keys.map(k=>id("wf-"+k).disabled?0:read(k));
      out.innerHTML=values.every(n=>valid(n)&&n<=1e12)?calc(...values):foot("Укажи неотрицательные суммы и ставки.");
    }
    for(const k of keys) id("wf-"+k).oninput=run;
    run();return run;
  }
  actions.wealth=()=>{
    const cash=cents(balance(todayStr())), owed=debt(), o=S.settings.externalAssets||{};
    pane("Чистый капитал",`<div id="wa-result" aria-live="polite"></div>
      ${line("На счетах",rub(cash))}${line("Остатки активных кредитов",rub(owed))}
      ${field("property","Оценка имущества, ₽",o.property||0)}
      ${field("external","Накопления и инвестиции вне счетов, ₽",o.external||0)}
      ${field("otherDebt","Другие долги вне кредитов и счетов, ₽",o.otherDebt||0)}
      ${foot("Укажи только то, что ещё не входит в счета и кредиты. Если задолженность по карте уже включена в кредит и в отрицательный баланс счёта, проверь дублирование. Цели и подушка отдельно не прибавляются.")}
      ${isObserver()?"":button("Сохранить оценки","saveWealth")} ${button("Накопления","compound")}`);
    bind(["property","external","otherDebt"],(p,e,d)=>{
      const assets=cash+cents(p)+cents(e), debts=owed+cents(d);
      return grid(stat("Чистый капитал",rub(assets-debts)),stat("Счета и активы",rub(assets)),stat("Долги",rub(debts)));
    });
  };
  actions.saveWealth=()=>{
    if(isObserver()) return;
    const values=Object.fromEntries(["property","external","otherDebt"].map(k=>[k,read(k)]));
    if(!Object.values(values).every(n=>valid(n)&&n<=1e12)) return toast("Проверь суммы");
    S.settings.externalAssets=values;
    if(save()) toast("Оценки сохранены");
  };
  actions.compound=()=>{
    pane("Прогноз накоплений",field("initial","Уже накоплено, ₽",options().savings||0)+
      '<div class="wo-fields">'+field("monthly","Взнос в месяц, ₽",0)+field("yield","Годовая ставка, %",0)+'</div><div id="wa-result"></div>'+
      foot("Ежемесячная капитализация и взнос в конце месяца. Постоянная ставка, без налогов и инфляции. Сценарий не сохраняется."));
    bind(["initial","monthly","yield"],(initial,monthly,rate)=>{
      if(rate>100) return "Ставка от 0 до 100%";
      return [1,3,5].map(y=>{
        const paid=cents(initial)+cents(monthly)*12*y, value=accumulate(cents(initial),cents(monthly),rate,y*12);
        if(!Number.isSafeInteger(value)) return "Сумма слишком велика для точного расчёта.";
        return line("Через "+y+({1:" год",3:" года",5:" лет"})[y],rub(value)+"<small>Проценты · "+rub(value-paid)+"</small>");
      }).join("");
    });
  };
  function payments(){return sum(loans(),c=>cents(c.payment));}
  function essentials(){
    const costs=ww30Data(ymNow()).exp;
    return options().essential||((sum(costs,r=>cents(r.full))+payments())/100);
  }
  actions.reserveTest=()=>{
    pane("Если доход снизится",field("fund","Доступная подушка, ₽",options().savings||0)+
      field("needs","Обязательные расходы с кредитами в месяц, ₽",essentials())+
      field("retained","Сохранится дохода в месяц, ₽",0)+field("duration","Цель в месяцах",options().months||6)+
      '<div id="wa-result"></div>'+foot("Проверь, включены ли еда, лекарства и другие необходимые покупки. По умолчанию берём расходы из настроек подушки или сумму регулярных платежей и кредитов. Сценарий не меняет настройки.")+button("Настроить подушку","configure"));
    bind(["fund","needs","retained","duration"],(fund,needs,retained,n)=>{
      if(!Number.isInteger(n)||n<1||n>120||!needs) return "Задай расходы и срок от 1 до 120 месяцев.";
      const gap=Math.max(0,cents(needs)-cents(retained)),capital=cents(fund);
      return line("Из подушки в месяц",rub(gap))+line("Срок без пополнения",gap?fmt(capital/gap)+" мес.":"Доход покрывает расходы")+
        line("Необходимо на выбранный срок",rub(gap*n))+line("Осталось накопить",rub(Math.max(0,gap*n-capital)))+
        line("При полной потере дохода",fmt(capital/cents(needs))+" мес.");
    });
  };
  function summary(d,p){
    const limit=p.low-cents(d.reserve), nearest=p.rows.find(r=>r.change<0);
    const tip=limit<0?"До "+date(d.end)+" для сохранения резерва не хватит "+rub(-limit):
      nearest?date(nearest.date)+" · "+esc(nearest.name)+" · "+rub(-nearest.change):"Посмотреть план и сценарии";
    return '<div class="wa-summary"><div class="wf-title"><strong>Финансовый помощник</strong>'+button("Подробнее","advisor")+'</div><small>'+tip+'</small></div>';
  }
  actions.advisor=()=>{
    const d=forecast(),p=outlook(d), cap=p.low-cents(d.reserve), current=ymNow();
    const late=calendar(ymShift(current,-1),current).filter(r=>r.remaining&&r.date<d.today);
    const pending=p.rows.filter(r=>r.change<0).slice(0,3);
    const last=(S.importBatches||[]).filter(b=>!b.cancelledAt).sort((a,b)=>b.createdAt-a.createdAt)[0];
    const previous=ymShift(current,-1);
    const byCat=new Map();
    for(const t of S.transactions){
      if(!actual(t)||t.type!=="expense"||t.creditId||t.categoryId==="c_credit") continue;
      const ym=t.date.slice(0,7);
      if(![current,previous].includes(ym)||t.date.slice(8)>d.today.slice(8)) continue;
      const v=byCat.get(t.categoryId)||[0,0];
      v[ym===current?0:1]+=cents(t.amount);byCat.set(t.categoryId,v);
    }
    const growth=[...byCat].filter(([,v])=>v[1]>0&&v[0]>v[1]).sort((a,b)=>(b[1][0]-b[1][1])-(a[1][0]-a[1][1]))[0];
    pane("Финансовый помощник",grid(stat("На сегодня",rub(p.left)),stat("На 7 дней",rub(p.week)),stat("Минимум за 90 дней",rub(p.low)))+
      (d.income?line("До поступления · "+date(d.income.date),p.days+" дн. · "+money(d.income.amount)):foot("Нет ожидаемых поступлений на 90 дней. Проверь план доходов."))+
      late.map(r=>line("Проверь задержку · "+esc(r.name),date(r.date)+" · "+rub(r.remaining),"neg")).join("")+
      '<h4>Ближайшие списания</h4>'+(pending.map(r=>line(date(r.date)+" · "+esc(r.name),rub(-r.change))).join("")||"Платежей в прогнозе нет")+
      '<h4>На что обратить внимание</h4>'+
      (growth?foot(esc(cat(growth[0])?.name||"Расходы")+" · рост на "+fmt((growth[1][0]/growth[1][1]-1)*100)+"% к тому же числу прошлого месяца. Разница "+rub(growth[1][0]-growth[1][1])+"."):"")+
      (cap<0?line("Не хватает до резерва",rub(-cap),"neg"):line("Запас сверх резерва на 90 дней",rub(cap),"pos"))+
      foot("Учтены плановые поступления и платежи. Перед досрочным взносом вычти повседневные траты и проверь задержку доходов в сценариях.")+
      (last?line("Последний импорт · "+new Date(last.createdAt).toLocaleDateString("ru-RU"),"Операции по "+date(last.to)):foot("Нет истории импортов. Проверь периоды выписок."))+
      '<div class="wf-actions">'+button("Календарь доходов","paydates")+button("Сценарии","simulate")+button("Подписки и цены","patterns")+button("Подушка","reserveTest")+button("Накопления","compound")+button("Капитал","wealth")+button("Выписки","statements")+'</div>'+
      foot("Расчёт на устройстве по текущим записям. Дата импорта не подтверждает полноту выписки."));
  };
  function scenario(d,source,mode,days,cost,when,daily){
    const events=[];
    for(const e of d.events){
      if(e.kind!=="ожидается" || (source && source!==e.source)) events.push(e);
      else if(mode==="delay"){
        const shifted=plus(e.date,days);
        if(shifted<=d.end) events.push({...e,date:shifted});
      } else if(mode!=="lost") events.push(e);
    }
    if(cost) events.push({date:when,name:"Разовая покупка",amount:-cost});
    if(daily) for(let date=d.today;date<=d.end;date=plus(date,1)) events.push({date,name:"Дополнительные расходы",amount:-daily});
    const p=outlook({...d,events});
    return {low:p.low,closing:p.rows.at(-1)?.after??p.cash,gap:p.gap,room:p.low-cents(d.reserve)};
  }
  actions.simulate=()=>{
    const d=forecast(),sources=[...new Map(d.events.filter(e=>e.source).map(e=>[e.source,e.name]))];
    pane("Что будет, если…",`<div class="wf-actions">${button("Кредит или вклад","compareRate")}${button("Закрыть долги за срок","deadline")}${button("Потеря дохода","reserveTest")}</div>
      <h4>Деньги на 90 дней</h4>
      <label>Доход<select id="wa-source"><option value="">Все плановые доходы</option>${sources.map(([k,n])=>'<option value="'+esc(k)+'">'+esc(n)+'</option>').join("")}</select></label>
      <div class="wo-fields"><label>Сценарий<select id="wa-mode"><option value="base">По плану</option><option value="delay">Задержка</option><option value="lost">Без дохода</option></select></label>
      ${field("delay","Задержка, дней",30)}</div>
      ${!sources.length?foot("Нет будущих плановых доходов в этом периоде. Можно проверить покупки."):""}
      ${field("cost","Разовая трата, например отпуск, ₽",0)}
      <label>Дата траты <input type="date" id="wa-date" min="${d.today}" max="${d.end}" value="${d.today}"></label>
      ${field("everyday","Дополнительно на каждый день, ₽",0)}
      <div id="wa-result" aria-live="polite"></div>
      ${foot("Меняются только будущие плановые доходы выбранного источника. Задержка сдвигает каждое поступление на указанное число дней. Записанные операции остаются на своих датах. Ежедневные траты добавляются с сегодняшнего дня сверх плана. Сценарий не сохраняется.")}`);
    const source=id("wa-source"),mode=id("wa-mode"),when=id("wa-date");
    mode.disabled=source.disabled=!sources.length;
    const run=bind(["delay","cost","everyday"],(days,cost,daily)=>{

      if((mode.value==="delay"&&(!Number.isInteger(days)||days>365))||!when.value||when.value<d.today||when.value>d.end) return "Проверь дату и задержку от 0 до 365 целых дней.";
      const base=scenario(d,"","base",0,0,when.value,daily);
      const r=scenario(d,source.value,mode.value,days,cost,when.value,daily);
      return line("Минимум по исходному плану с ежедневными тратами",rub(base.low))+
        line("Минимум по сценарию",rub(r.low),flag(r.low))+line("Остаток на "+date(d.end),rub(r.closing))+
        line(r.room<0?"Не хватит до резерва":"Запас сверх резерва",rub(Math.abs(r.room)),flag(r.room))+
        (r.gap?foot("Первая нехватка · "+date(r.gap.date)+" · "+esc(r.gap.name)+" · "+rub(-r.gap.after)):foot("По этому сценарию за 90 дней отрицательного остатка нет."));
    });
    source.onchange=when.onchange=run;
    mode.onchange=()=>{id("wf-delay").disabled=mode.value!=="delay";run();};
    mode.onchange();
  };
  function compare(c,amount,rate,n){
    // Два одинаковых бюджета. Разница платежей каждый месяц пополняет вклад.
    let standard=cents(c.balance),early=standard-amount,deposit=amount,reinvest=0;
    for(let i=1;i<=n;i++){
      const due=cents(ww316CrPay(c,ymShift(ymNow(),i)).amount);
      standard+=Math.round(standard*(+c.rate||0)/1200);
      early+=Math.round(early*(+c.rate||0)/1200);
      const a=Math.min(standard,due),b=Math.min(early,due);
      standard-=a;early-=b;
      deposit+=Math.round(deposit*rate/1200);
      reinvest+=Math.round(reinvest*rate/1200)+a-b;
    }
    return {standard,early,deposit,reinvest,diff:reinvest-early-(deposit-standard)};
  }
  actions.compareRate=()=>{
    const list=loans();
    if(!list.length) return pane("Кредит или вклад","Нет активных кредитов с указанным остатком.");
    pane("Кредит или вклад",'<select id="wa-loan">'+list.map((c,i)=>'<option value="'+i+'">'+esc(c.name)+'</option>').join("")+'</select>'+
      field("lump","Свободная сумма, ₽",0)+field("deposit","Чистая ставка вклада, % годовых",0)+field("term","Срок сравнения, мес.",12)+
      '<div id="wa-result"></div>'+foot("Сравниваем вклад с немедленным взносом в основной долг. Ежемесячный платёж сохраняется, разница после закрытия кредита идёт на вклад. Проценты начисляются ежемесячно, ставки постоянные. Проверь условия досрочного взноса у банка."));
    const run=bind(["lump","deposit","term"],(amount,rate,n)=>{
      const c=list[+id("wa-loan").value];
      const info=line("Долг · "+(+c.rate||0)+"% годовых",money(c.balance));
      if(!amount||amount>c.balance||rate>100||!Number.isInteger(n)||n<1||n>120) return info+foot("Введи сумму в пределах долга, ставку до 100% и срок 1–120 месяцев.");
      const r=compare(c,cents(amount),rate,n);
      if(!Object.values(r).every(Number.isSafeInteger)) return "Проверь суммы, ставки и срок.";
      return info+line("Вклад минус долг в конце срока",rub(r.deposit-r.standard))+
        line("Досрочное погашение · накоплено минус долг",rub(r.reinvest-r.early))+
        line(r.diff===0?"Результат одинаков":r.diff>0?"Выгоднее погашение на":"Выгоднее вклад на",rub(Math.abs(r.diff)),"pos");
    });
    id("wa-loan").onchange=run;
  };
  function required(list,months){
    const enough=n=>{
      const r=payoff(list,n/100,ymNow(),"rate");
      return !r.never&&r.months<=months;
    };
    let lo=0,hi=sum(list,c=>cents(c.balance)*(1+(+c.rate||0)/1200));
    hi=Math.ceil(hi)+list.length;
    if(!Number.isSafeInteger(hi)||!enough(hi)) return null;
    while(lo<hi){
      const mid=lo+Math.floor((hi-lo)/2);
      if(enough(mid)) hi=mid;else lo=mid+1;
    }
    return payoff(list,hi/100,ymNow(),"rate");
  }
  actions.deadline=()=>{
    const list=loans();
    if(!list.length) return pane("Доход для погашения","Нет активных кредитов с положительным остатком.");
    pane("Доход для погашения",field("deadline","Закрыть за сколько месяцев?",24)+field("living","Расходы без кредитов в месяц, ₽",Math.max(0,essentials()-payments()/100))+
      '<div id="wa-result"></div>'+foot("Со следующего месяца, сначала высокая ставка. К обычным платежам подбирается постоянная доплата, высвободившиеся деньги идут на другие кредиты. Доход рассчитан по самому большому платежу. Добавь к расходам покупки вне плана и желаемые накопления."));
    bind(["deadline","living"],(n,living)=>{
      if(!Number.isInteger(n)||n<1||n>600) return "Срок от 1 до 600 целых месяцев";
      const r=required(list,n);
      if(!r) return "Проверь льготные периоды и ставки. Расчёт за этот срок недоступен.";
      const peak=Math.max(...r.schedule.map(x=>x.paid));
      return line("Необходимый доход в месяц",rub(peak+cents(living)))+
        line("Максимум на долги в месяц",rub(peak))+line("Последний платёж",label(r.schedule.at(-1).ym))+line("Проценты за срок",rub(r.interest));
    });
  };
  return {summary,calendar,patterns,scenario,accumulate,required,compare};
})();
window.WalletAdvisor=WalletAdvisor;
