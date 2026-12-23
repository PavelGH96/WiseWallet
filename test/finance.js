"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const F = require("../js/finance");
const data = { today:"2028-02-28", until:"2028-03-01", balance:950, reserve:100, spent:50,
  events:[{date:"2028-03-01",amount:2000},{date:"2028-02-29",amount:-300}] };
test("Лимит учитывает 29 февраля, резерв и уже потраченное ровно один раз",()=>{
  const p = F.outlook(data);
  assert.deepEqual([p.days,p.limit,p.left,p.low],[2,30000,25000,65000]);
});
test("Покупка выявляет дефицит до зарплаты, не меняя данные",()=>{
  const p = F.outlook({...data,purchase:700});
  assert.equal(p.gap.date,"2028-02-29");
  assert.equal(p.left,0);
  assert.equal(data.balance,950);
  assert.equal(F.outlook({...data,balance:-1}).gap.date,data.today);
});
test("Списание до поступления в тот же день",()=>{
  const p = F.outlook({...data,events:[...data.events,{date:data.until,amount:-1000}]});
  assert.equal(p.low,-35000);
});
test("Аналитика сравнивает равные интервалы без переводов и будущих расходов",()=>{
  const tx = ["2026-03-01","2026-03-03","2026-03-04","2026-03-05"].map((date,i)=>({date,type:"expense",amount:10+i,transfer:i===1?"g":null}));
  const r = F.insights(tx,"2026-03-03","2026-03-04");
  assert.deepEqual([r.prev,r.expense,r.prior,r.rows[0].delta],["2026-03-01",1200,1000,200]);
});
test("Порядок погашения, ограничение платежа и сохранность исходного долга",()=>{
  const loans=[{name:"A",rate:18,payment:900,balance:12000,status:"active"},{name:"B",rate:0,payment:300,balance:1500,status:"active"}];
  const a=F.payoff(loans,500,"2026-12","rate"), b=F.payoff(loans,500,"2026-12","small");
  assert.deepEqual([a.first.name,b.first.name,a.first.ym,loans[0].balance],["A","B","2027-01",12000]);
  assert.ok(a.interest<b.interest && a.months<=b.months);
  assert.equal(F.payoff(loans,50000,"2026-12","rate").months,1);
  assert.ok(F.payoff([{...loans[0],payment:0}],0,"2026-12","regular").never);
});
test("Общие, личные и старые расходы учитываются единожды",()=>{
  const tx=["family","a","b",null,"other"].map((whose,i)=>({whose,type:"expense",date:"2026-04-15",amount:100,transfer:i===4?"x":null}));
  const r=F.household(tx,"2026-04","2026-04-15",[{id:"a"},{id:"family"}],{total:500,a:50});
  assert.deepEqual([r.expense,r.limit,...r.rows.map(x=>x.amount)],[40000,50000,10000,10000,20000]);
});
test("Неделя учитывает списание до зарплаты и не расходует резерв",()=>{
  const result=F.outlook({...data,events:[...data.events,{date:data.until,amount:-100}]});
  assert.deepEqual([result.left,result.week],[20000,45000]);
  assert.equal(F.outlook({...data,reserve:1000}).week,0);
  assert.equal(F.outlook({...data,until:"2028-03-09",events:[]}).week,58000);
});
test("Помесячный долг сходится с платежами и процентами по каждой стратегии",()=>{
  const loans=[{name:"A",rate:18,payment:900,balance:12000,status:"active",graceFrom:"2027-01-01",graceTo:"2027-02-28",gracePayment:200},
    {name:"B",rate:0,payment:300,balance:1500,status:"active"}];
  for(const mode of ["regular","rate","small"]){
    const r=F.payoff(loans,500,"2026-12",mode);
    assert.equal(r.schedule.length,r.months);
    assert.equal(r.schedule[0].ym,"2027-01");
    assert.equal(r.schedule[0].paid,mode==="regular"?50000:100000);
    let balance=1350000,interest=0;
    for(const row of r.schedule){
      balance+=row.charge-row.paid;
      interest+=row.charge;
      assert.equal(balance,row.left);
      assert.equal(interest,row.interest);
    }
    assert.equal(balance,0);
    assert.equal(interest,r.interest);
    assert.equal(r.closed.reduce((a,b)=>a+b.payment,0),120000);
  }
});
