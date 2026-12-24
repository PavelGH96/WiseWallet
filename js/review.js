/* Сверка и проверка выписок. Балансы и сравнения считаем в копейках. */
const WalletReview = (() => {
  const cents = n=>Math.round(Number(n)*100);
  const rub = n=>money(n/100);
  const norm = s=>String(s||"").normalize("NFC").toLowerCase().replace(/ё/g,"е").replace(/[^а-яa-z0-9]+/g," ").trim();
  const day = date=>date.split("-").reverse().join(".");
  const account = id=>S.accounts.find(a=>a.id===id);
  const byId = id=>document.getElementById(id);
  const label = t=>esc(t.note || cat(t.categoryId)?.name || "Без описания");
  const desc = t=>day(t.date)+" · "+esc(account(t.accountId)?.name||"Счёт")+" · "+(t.type==="income"?"+":"−")+money(t.amount);
  const modal = (title,html)=>showModal('<div class="mhead"><h3>'+title+'</h3><button class="x" aria-label="Закрыть" onclick="closeModal()">×</button></div><div class="wr">'+html+'</div>');
  const button = (text,key,primary=false)=>'<button type="button" class="btn btn-sm '+(primary?"btn-primary":"btn-ghost")+'" data-wr="'+key+'">'+text+'</button>';
  function bind(actions) {
    document.querySelectorAll(".wr [data-wr]").forEach(b=>b.onclick=actions[b.dataset.wr]);
  }
  function finish(next) {
    const ok=save();
    closeModal(); render(activePage());
    if(ok!==false) next();
  }
  function adjustment(id,date) {
    return (S.bankChecks||[]).reduce((sum,x)=>sum+(x.accountId===id && x.date<=date && !x.reversed && x.applied ? x.delta : 0),0)/100;
  }
  function parse(v) {
    const s=v.replace(/\s/g,"").replace(",",".");
    return /^-?\d+(\.\d{1,2})?$/.test(s) && Number.isSafeInteger(cents(s)) ? cents(s) : null;
  }
  function reconcile() {
    const actions={review:queue,upload};
    const accounts=S.accounts.filter(a=>!a.archived);
    const history=(S.bankChecks||[]).slice().sort((a,b)=>b.createdAt-a.createdAt);
    const cards=accounts.map((a,i)=>{
      const app=cents(accBalance(a.id)), prev=history.find(x=>x.accountId===a.id);
      async function record(apply) {
        const bank=parse(byId("wr-bank-"+i).value);
        if(bank===null) return toast("Введите остаток с точностью до копейки");
        const delta=bank-app, date=todayStr();
        if(apply && !delta) return toast("Остатки уже совпадают");
        if(apply && !await wwConfirm("Счёт «"+a.name+"» изменится на "+rub(delta)+". В доходы и расходы корректировка не войдёт.",{title:"Установить остаток "+rub(bank)+"?",okText:"Скорректировать"})) return;
        if(isObserver()) return;
        if(account(a.id)!==a || a.archived || date!==todayStr() || cents(accBalance(a.id))!==app) {
          reconcile(); return toast("Данные изменились. Сверьте счёт повторно");
        }
        (S.bankChecks ||= []).push({id:uid(),date,createdAt:Date.now(),accountId:a.id,app,bank,delta,applied:apply});
        finish(reconcile);
      }
      actions["add"+i]=()=>{
        const bank=parse(byId("wr-bank-"+i).value);
        const delta=bank-app;
        if(bank===null || !delta || account(a.id)!==a || cents(accBalance(a.id))!==app) return reconcile();
        closeModal(); openTxModal({accountId:a.id,type:delta>0?"income":"expense",amount:Math.abs(delta)/100});
      };
      actions["log"+i]=()=>record(false);
      actions["fix"+i]=()=>record(true);
      return '<section><div class="wr-line"><b>'+esc(a.name)+'</b><b>'+rub(app)+'</b></div>'+
        (prev?'<div class="sub">Сверка '+day(prev.date)+' · в банке '+rub(prev.bank)+'</div>':"")+
        '<label class="fg">В банке, ₽<input id="wr-bank-'+i+'" inputmode="decimal" placeholder="Введите сумму"></label>'+
        '<div id="wr-diff-'+i+'" aria-live="polite"></div><div class="wr-line">'+button("Записать сверку","log"+i)+button("Внести операцию","add"+i)+button("Скорректировать","fix"+i,true)+'</div></section>';
    }).join("");
    const log=history.map((x,i)=>{
      actions["undo"+i]=async()=>{
        if(!await wwConfirm("Остаток изменится на "+rub(-x.delta)+".",{title:"Отменить корректировку?",okText:"Отменить корректировку",cancelText:"Оставить"})) return;
        if(isObserver() || x.reversed || !S.bankChecks.includes(x)) return;
        x.reversed=Date.now(); finish(reconcile);
      };
      return '<section><b>'+esc(account(x.accountId)?.name||"Счёт")+'</b> · '+new Date(x.createdAt).toLocaleString("ru-RU")+
        '<div class="sub">В приложении '+rub(x.app)+' · в банке '+rub(x.bank)+'</div>'+
        (x.reversed?"Корректировка отменена":x.applied?"Корректировка "+rub(x.delta):x.delta?"Расхождение "+rub(x.delta):"Совпадает")+
        (x.applied && !x.reversed && !isObserver()?button("Отменить корректировку","undo"+i):"")+'</section>';
    }).join("");
    modal("Сверка остатков",'<p class="sub">Сравните баланс на сегодня с банком. Запись сверки сохраняет результат без изменения баланса.</p><div class="wr-line">'+button("На проверку","review")+button("Загрузить выписку","upload")+'</div>'+
       (isObserver()?"":cards)+'<details><summary>История сверок · '+history.length+'</summary>'+log+'</details>');
    bind(actions);
    accounts.forEach((a,i)=>{
      const field=byId("wr-bank-"+i);
      if(!field) return;
      field.oninput=()=>{
        const n=parse(field.value), delta=n-cents(accBalance(a.id));
        const el=byId("wr-diff-"+i);
        el.textContent=n===null?"":delta?"Разница "+(delta>0?"+":"")+rub(delta):"Остатки совпадают";
        el.className=delta?"":"pos";
        const matches=n!==null && delta ? S.transactions.filter(t=>t.accountId===a.id && t.date<=todayStr() && cents(t.amount)===Math.abs(delta)):[];
        if(matches.length) el.textContent+=" · Проверьте сумму в истории за "+matches.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).map(t=>day(t.date)).join(", ");
        document.querySelector('[data-wr="add'+i+'"]').disabled=n===null || !delta;
        document.querySelector('[data-wr="fix'+i+'"]').disabled=n===null || !delta;
        document.querySelector('[data-wr="log'+i+'"]').disabled=n===null;
      };
      field.oninput();
    });
  }
  function upload(accountId){
    if(isObserver()) return;
    const input=document.createElement("input");
    input.type="file"; input.accept=".pdf,.csv,.txt,.xls,.xlsx";
    input.onchange=()=>{closeModal();ww23CsvPick(input,typeof accountId==="string"?accountId:undefined)};
    input.click();
  }
  function merchant(note){
    // Удаляем только явные служебные хвосты, сохраняя различия между получателями.
    const raw=String(note||"").replace(/\s*·\s*[^·]+$/u,"").replace(/\.?\s*операция по (?:карте|сч[её]ту).*$/i,"")
      .replace(/\s+(?:rrn|auth|terminal|терминал|заказ)\s*[:#№-]?\s*\d{4,}\s*$/i,"");
    const key=norm(raw);
    return key.length>=3 && /[a-zа-я]/.test(key) && !/^(?:перевод|оплата|списание|пополнение|покупка|сбп)(?: денег| по сбп| картой| на карту)?$/.test(key)?key:"";
  }
  function rule(note,type) {
    const exact=norm(note),key=merchant(note);
    if(!exact) return;
    const valid=x=>x.type===type && cat(x.categoryId)?.type===type;
    const rules=S.merchantRules||[];
    return rules.find(x=>x.key===exact && valid(x)) || (key?rules.find(x=>x.key===key && valid(x)):undefined);
  }
  function learn(t) {
    const key=merchant(t.note);
    if(!key || cat(t.categoryId)?.type!==t.type || t.transfer || ["c_credit","c_tr_in","c_tr_out"].includes(t.categoryId)) return;
    const rules=S.merchantRules ||= [];
    const old=rule(t.note,t.type)||rules.find(x=>x.key===key && x.type===t.type);
    const previous=old?.categoryId, entry=old||{id:uid(),key,type:t.type};
    entry.categoryId=t.categoryId;
    if(!old) rules.push(entry);
    const chosen=t.categoryId;
    return ()=>{
      const now=S.merchantRules.find(r=>r.id===entry.id);
      if(!now || now.categoryId!==chosen) return;
      if(old) now.categoryId=previous;
      else S.merchantRules=S.merchantRules.filter(r=>r!==now);
    };
  }
  function correct(old,t){
    if(old.categoryId===t.categoryId || old.transfer || !old.tags?.includes("импорт")) return;
    const undo=learn(t);
    if(undo) delete t.needsReview;
    return undo;
  }
  function rules() {
    const actions={back:queue};
    const cards=(S.merchantRules||[]).map((r,i)=>{
      actions["remove"+i]=()=>{
        if(isObserver()) return;
        S.merchantRules=S.merchantRules.filter(x=>x.id!==r.id);finish(rules);
      };
      return '<section><b>'+esc(r.key)+'</b><div class="wr-line">'+(r.type==="income"?"Доход":"Расход")+" · "+esc(cat(r.categoryId)?.name||"Категория удалена")+button("Забыть","remove"+i)+'</div></section>';
    }).join("");
    modal("Правила категорий",button("К проверке","back")+'<p class="sub">При импорте и исправлении загруженной операции запоминаем выбранную вручную категорию для такого же описания и типа операции. Регистр и знаки препинания не важны. После удаления правила обычные подсказки остаются.</p>'+(cards||"Правил пока нет"));
    bind(actions);
  }
  function plans(t,index) {
    const ym=t.date.slice(0,7);
    const loans=t.type==="expense"?S.credits.filter(c=>c.status==="active" && c.payDay).map(c=>({...c,kind:"credit",categoryId:"c_credit"})):[];
    return loans.concat(S.recurring.filter(r=>r.type===t.type && cat(r.categoryId)).map(r=>({...r,kind:r.type==="income"?"recur-inc":"recur"})))
      .filter(x=>cents(wwReminderBalance(x,x.kind,ym,index))===cents(t.amount));
  }
  function exact(t,candidates) {
    const matches=candidates.filter(p=>norm(p.name) && norm(p.name)===norm(t.note));
    return matches.length===1 ? matches[0] : null;
  }
  function assign(t,p) {
    t.categoryId=p.categoryId;
    if(p.kind==="credit") t.creditId=p.id;
    delete t.needsReview;
  }
  function named(t) {
    if(!norm(t.note) || ![...S.credits,...S.recurring].some(p=>norm(p.name)===norm(t.note))) return null;
    return exact(t,plans(t));
  }
  function prepare(t,x) {
    if(x.manualCategory) learn(t);
    const match=named(t);
    if(match && match.categoryId===t.categoryId) assign(t,match);
    else if(!x.manualCategory && !rule(t.note,t.type)) t.needsReview=true;
  }
  function linked() {
    const ids=new Set(Object.values(S.ww30Tx||{}).flat());
    for(const rec of Object.values(S.ww30Cr||{})) for(const p of rec.payments||[]) ids.add(p.txId);
    return ids;
  }
  function issues(onlyPairs=false) {
    const result=[], outgoing=[], seen=new Map(), buckets=new Map(), protectedIds=linked();
    const index=!onlyPairs && ledgerIndex(S.transactions,"0001-01","9999-12");
    const imported=new Set((S.importBatches||[]).flatMap(b=>b.entries.map(x=>x[0])));
    const accountIds=new Set(S.accounts.map(a=>a.id)),incomeAmounts=new Set(),dates=new Map();
    const isImport=t=>imported.has(t.id)||t.tags?.includes("импорт");
    for(const t of S.transactions) {
      if(t.transfer || t.splitId || t.creditId || (t.categoryId==="c_credit" && S.credits.some(c=>c.name===t.note)) || protectedIds.has(t.id) || t.tags?.includes("корректировка")) continue;
      if(!t.reviewed && t.type==="income"){
        const group=t.date+"|"+cents(t.amount);
        if(!buckets.has(group)) buckets.set(group,[]);
        buckets.get(group).push(t);incomeAmounts.add(cents(t.amount));
      }else if(!t.reviewed && t.type==="expense") outgoing.push(t);
      if(onlyPairs) continue;
      const key=wwImportKey(t), other=seen.get(key);
      if(!other) seen.set(key,t);
      if(other && !t.reviewed && (isImport(t)||isImport(other))) result.push({kind:"Возможный дубль",t,other});
      if(t.reviewed) continue;
      if(!isImport(t) && t.categoryId) continue;
      const candidates = t.needsReview || t.categoryId==="c_credit" || !t.categoryId ? plans(t,index).filter(p=>p.kind==="credit" || p.categoryId!==t.categoryId) : [];
      if(candidates.length) result.push({kind:"Плановый платёж",t,candidates});
      else if(t.needsReview || !cat(t.categoryId)) result.push({kind:"Категория",t});
    }
    const pairs=[];
    const sign=t=>/перевод|сбп|пополн|transfer|между сч[её]т|себе|своими карт/i.test(t.note)||["c_tr_out","c_tr_in"].includes(t.categoryId);
    for(const t of outgoing){
      const amount=cents(t.amount);
      if(!amount||!incomeAmounts.has(amount)||!accountIds.has(t.accountId)) continue;
      if(!dates.has(t.date)){
        if(!Number.isFinite(WalletFinance.day(t.date))) continue;
        dates.set(t.date,[t.date,WalletFinance.plus(t.date,1),WalletFinance.plus(t.date,-1)]);
      }
      for(const when of dates.get(t.date)){
        for(const other of buckets.get(when+"|"+amount)||[]){
          if(t.notPairs?.includes(other.id)||t.accountId===other.accountId||!accountIds.has(other.accountId)) continue;
          if(!sign(t)&&!sign(other)&&!(when===t.date&&t.needsReview&&other.needsReview&&(isImport(t)||isImport(other)))) continue;
          pairs.push({kind:"Возможный перевод",t,other,pair:true});
        }
      }
    }
    if(onlyPairs) return pairs;
    const paired=new Set(pairs.flatMap(x=>[x.t,x.other]));
    return pairs.concat(result.filter(x=>!paired.has(x.t)||x.other));
  }
  function queue() {
    const items=issues(),actions={rules,upload,bank:reconcile};
    const cards=items.map(({kind,t,other,pair,candidates},i)=>{
      const stamp=ww45Stable([t,other]);
      function valid(){
        if(isObserver()) return false;
        if(!S.transactions.includes(t) || (other && !S.transactions.includes(other)) || stamp!==ww45Stable([t,other]) ||
          !issues().some(a=>a.kind===kind && a.t===t && a.other===other)) {
          queue();toast("Список изменился. Проверьте ещё раз");return false;
        }
        return true;
      }
      const act=(title,name,fn,primary=false)=>{
        const id=name+i;
        actions[id]=()=>{if(valid()) return fn()};
        return button(title,id,primary);
      };
      const done=()=>{t.reviewed=true;delete t.needsReview;finish(queue)};
      let controls="";
      if(pair) {
        controls+=act("Объединить","pair",async()=>{
          if(!await wwConfirm("Обе записи останутся на счетах и перестанут учитываться как доход и расход.",{title:"Перевод на "+money(t.amount)+"?",okText:"Объединить"}) || !valid()) return;
          const group=uid();
          for(const row of [t,other]){
            row.beforePair={categoryId:row.categoryId,needsReview:!!row.needsReview};
            row.transfer=group;row.categoryId=row===t?"c_tr_out":"c_tr_in";
          }
          finish(queue);
        },true);
        controls+=act("Не перевод","no",()=>{(t.notPairs ||= []).push(other.id);finish(queue)});
      } else {
        if(candidates) {
          controls+='<select aria-label="Плановый платёж" id="wr-plan-'+i+'">'+candidates.map((p,j)=>'<option value="'+j+'">'+esc(p.name)+'</option>').join("")+'</select>';
          controls+=act("Связать с планом","link",()=>{
            const p=candidates[+byId("wr-plan-"+i).value];
            if(!plans(t).some(x=>x.id===p.id && x.kind===p.kind && x.categoryId===p.categoryId)) return queue();
            assign(t,p);done();
          },true);
        }
        if(!other && (!candidates || !t.categoryId)) {
          const cats=S.categories.filter(c=>c.type===t.type);
          controls+='<select aria-label="Категория" id="wr-category-'+i+'">'+cats.map((c,j)=>'<option value="'+j+'" '+(c.id===t.categoryId?"selected":"")+'>'+esc(c.name)+'</option>').join("")+'</select>';
          controls+=act("Подтвердить","approve",()=>{
            const c=cats[+byId("wr-category-"+i).value];
            if(!c || !cat(c.id)) return;
            t.categoryId=c.id;learn(t);done();
          },true);
        }
        controls+=act("Изменить","edit",()=>{closeModal();editTx(t.id)});
        if(other) controls+=act("Удалить повтор","delete",async()=>{
          if(await wwConfirm("Удалить верхнюю операцию на "+money(t.amount)+"? Вторая запись останется.",{title:"Удалить повтор?",okText:"Удалить",danger:true}) && valid()){
            S.transactions=S.transactions.filter(x=>x!==t);finish(queue);
          }
        });
        if(other || t.categoryId) controls+=act(other?"Оставить обе":"Оставить как есть","keep",done);
      }
      return '<section><div class="wr-kind">'+kind+'</div><b>'+label(t)+'</b><div class="sub">'+desc(t)+'</div>'+
        (other?'<b>'+label(other)+'</b><div class="sub">'+desc(other)+'</div>':"")+
        '<div class="wr-line">'+(isObserver()?"":controls)+'</div></section>';
    });
    const pairs = S.transactions.filter(t=>t.beforePair && t.transfer && t.type==="expense");
    const previous = pairs.map((t,i)=>{
      const pair=wwTransferPair(t.transfer);
      if(!pair?.inc.beforePair) return "";
      const stamp=ww45Stable(pair);
      actions["unpair"+i]=async()=>{
        if(isObserver() || !await wwConfirm("Обе операции снова будут учитываться как расход и доход.",{title:"Разъединить перевод?",okText:"Разъединить"})) return;
        const live=wwTransferPair(t.transfer);
        if(isObserver() || !live || stamp!==ww45Stable(live)) return queue();
        for(const row of [live.out,live.inc]){
          Object.assign(row,row.beforePair);delete row.transfer;delete row.beforePair;
        }
        (live.out.notPairs ||= []).push(live.inc.id);
        finish(queue);
      };
      return '<section>'+desc(t)+' → '+esc(account(pair.inc.accountId)?.name||"Счёт")+'<div>'+(!isObserver()?button("Разъединить","unpair"+i):"")+'</div></section>';
    }).join("");
    modal("На проверку",'<div class="wr-line">'+button("Сверка","bank")+button("Правила","rules")+button("Выписка","upload")+'</div>'+
      '<p class="sub">Предложений · '+items.length+'. Связывание с планом учитывает уже внесённую сумму без повторного списания.</p>'+
      (previous?'<details><summary>Объединённые переводы</summary>'+previous+'</details>':"")+
      (cards.join("")||'<div class="empty">Нет операций для проверки</div>'));
    bind(actions);
  }
  return {merchant,correct,adjustment,reconcile,queue,rule,rules,prepare,named,plans,exact,issues,upload};
})();
