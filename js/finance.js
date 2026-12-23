/* Чистые расчёты. Входные суммы в рублях, промежуточные расчёты и результаты в копейках. */
(function (root) {
  "use strict";
  const cents = n => Math.round((Number(n) || 0) * 100);
  const day = date => Date.parse(date + "T00:00:00Z") / 86400000;
  const plus = (date, n) => new Date((day(date) + n) * 86400000).toISOString().slice(0,10);
  const sum = (rows, get) => rows.reduce((a, r) => a + get(r), 0);

  function outlook({today, balance, events, spent, reserve, until, purchase = 0}) {
    const days = Math.max(1, day(until) - day(today));
    const cash = cents(balance) - cents(purchase);
    let running = cash, low = cash, gap = cash < 0 ? {date:today, name:"Текущий остаток", after:cash} : null;
    // Бюджет на день считаем по доступным деньгам до ближайшего дохода.
    // Уже сделанные сегодня покупки вычитаются один раз из дневной доли.
    const used = cents(spent), floor = cents(reserve);
    let pool = cash - floor;
    const payday=events.some(x=>x.date===until && x.amount>0);
    const rows = [...events].sort((a,b) => a.date.localeCompare(b.date) || a.amount - b.amount).map(e => {
      running += cents(e.amount);
      const row = {...e, change:cents(e.amount), after:running};
      if (!gap && running < 0) gap = row;
      if (e.date < until || (e.date===until && e.amount<0 && payday)) pool = Math.min(pool, running - floor);
      low = Math.min(low, running);
      return row;
    });
    const limit = Math.max(0, Math.floor((pool + used) / days));
    // До зачисления не разрешаем тратить будущий доход. Проверяем также минимум недели.
    const weekEnd=plus(today,6);
    const ceiling=rows.reduce((n,r)=>r.date<=weekEnd?Math.min(n,r.after-floor):n,pool);
    const week=Math.max(0,Math.min(ceiling,limit*Math.min(days,7)-used));
    return {days, until, cash, pool, limit, used, left:Math.max(0,Math.min(limit-used,week)), week, low, gap, rows};
  }
  function insights(transactions, from, to) {
    const categories = new Map(), prev = from && plus(from,-(day(to)-day(from)+1));
    let income = 0, expense = 0, prior = 0;
    for (const t of transactions) {
      if (t.transfer || t.tags?.includes("корректировка") || t.date > to || (prev && t.date < prev)) continue;
      const before = from && t.date < from;
      if (t.type === "income") {
        if (!before) income += cents(t.amount);
        continue;
      }
      const key = t.categoryId || "";
      if (!categories.has(key)) categories.set(key,{key,current:0,previous:0,items:[]});
      const row = categories.get(key), amount = cents(t.amount);
      if (before) { prior += amount; row.previous += amount; }
      else { expense += amount; row.current += amount; row.items.push(t); }
    }
    const rows = [...categories.values()].map(r=>({...r,delta:r.current-r.previous}));
    rows.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
    return {rows, income, expense, prior, prev};
  }
  // Одинаковая сумма обязательных платежей и доплаты в обоих сценариях.
  // Освободившийся платёж переходит следующему кредиту. В льготный период
  // применяем заданный платёж и не направляем на этот кредит доплату.
  function payoff(credits, extra, startMonth, mode) {
    const loans = credits.filter(c=>c.status==="active" && cents(c.balance)>0)
      .map(c=>({...c, left:cents(c.balance), regular:cents(c.payment), rate:Math.max(0,+c.rate||0)}));
    const budget = sum(loans,c=>c.regular)+cents(extra);
    let interest=0, first=null;
    const closed=[], schedule=[];
    for (let month=1; month<=600; month++) {
      const dt = new Date(startMonth+"-01T00:00:00Z");
      dt.setUTCMonth(dt.getUTCMonth()+month);
      const ym=dt.toISOString().slice(0,7);
      let spare=budget,paid=0;
      const previousInterest=interest;
      const eligible=[];
      for (const c of loans) {
        if (!c.left) continue;
        const grace = c.graceFrom && c.graceTo && c.graceFrom.slice(0,7)<=ym && c.graceTo.slice(0,7)>=ym;
        const charge=Math.round(c.left*c.rate/1200);
        interest+=charge;
        c.left+=charge;
        if (!Number.isSafeInteger(c.left)) return {never:true,first};
        const due=grace ? cents(c.gracePayment) : c.regular;
        spare+=due-c.regular;
        const pay=Math.min(c.left,due);
        spare-=pay; paid+=pay;
        c.left-=pay;
        if (!c.left) closed.push({name:c.name,ym,payment:c.regular});
        else if (!grace) eligible.push(c);
      }
      if (mode!=="regular") {
        eligible.sort((a,b)=> mode==="rate" ? b.rate-a.rate || a.left-b.left : a.left-b.left || b.rate-a.rate);
        for (const c of eligible) {
          if (spare<=0) break;
          const pay=Math.min(spare,c.left);
          if (!first) first={name:c.name, amount:pay, ym};
          c.left-=pay;
          spare-=pay; paid+=pay;
          if (!c.left) closed.push({name:c.name,ym,payment:c.regular});
        }
      }
      const left=sum(loans,c=>c.left);
      if(![left,paid,interest].every(Number.isSafeInteger)) return {never:true,first};
      schedule.push({ym,left,paid,charge:interest-previousInterest,interest});
      if (!left) return {months:month,interest,closed,first,schedule};
    }
    return {never:true,first};
  }
  function household(transactions, month, today, people, limits) {
    const totals = new Map(people.map(person=>[person.id,{...person,amount:0,limit:cents(limits[person.id])}]));
    const other = {name:"Без отметки",amount:0,limit:0};
    let expense=0;
    for (const t of transactions) {
      if (t.type!=="expense" || t.transfer || t.tags?.includes("корректировка") || !t.date.startsWith(month+"-") || t.date>today) continue;
      const amount=cents(t.amount);
      (totals.get(t.whose)||other).amount+=amount;
      expense+=amount;
    }
    const rows=[...totals.values()];
    if (other.amount) rows.push(other);
    return {expense,limit:cents(limits.total),rows};
  }
  const api = {household, payoff, insights, cents, day, plus, sum, outlook};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.WalletFinance = api;
})(globalThis);
