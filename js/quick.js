/* Быстрые действия. Настройки отображения хранятся на устройстве. */
window.WalletQuick=(()=>{
  "use strict";
  const $=id=>document.getElementById(id);
  const {modal}=WalletPlan, {day,plus}=WalletFinance;
  const actions={},root=document.documentElement;
  const button=(key,title)=>'<button class="btn btn-ghost btn-sm" data-quick="'+key+'">'+title+'</button>';
  function store(k,v){try{localStorage.setItem(k,v)}catch{toast("Не удалось сохранить вид на устройстве")}}
  function privacy(){
    const hidden=root.classList.contains("ww-mask");
    const title=hidden?"Показать суммы":"Скрыть суммы";
    document.querySelectorAll('[data-quick="mask"]').forEach(b=>{
      b.title=title;b.setAttribute("aria-label",title);b.setAttribute("aria-pressed",hidden);
      if(!b.querySelector("svg")) b.textContent=title;
    });
  }
  actions.mask=()=>{store("ww-mask",root.classList.toggle("ww-mask")?"1":"0");privacy()};
  privacy();
  const blocks=[
    ["Обзор",".wf-overview"],["Быстрый ввод",".coins-card"],["Сводка","#dash-stats"],
    ["Планирование","#plan-stats"],["Динамика","#ww43-card"],["Платежи и категории","#dash-upcoming"],["Последние операции","#dash-recent"]
  ].map(([label,selector],i)=>{
    let el=document.querySelector("#page-dashboard "+selector);
    if(i===3) el=el.parentElement;
    if(i===5) el=el.parentElement.parentElement;
    el.dataset.block=i;
    return {el,label};
  });
  const defaults=()=>blocks.map((_,i)=>({i,size:"wide"}));
  let order=defaults(),simple=false;
  try{
    const v=JSON.parse(localStorage.getItem("ww-view"));
    if(v?.order.length===blocks.length&&new Set(v.order.map(x=>x.i)).size===blocks.length&&v.order.every(x=>Number.isInteger(x.i)&&blocks[x.i]&&["wide","half","off"].includes(x.size))){
      order=v.order;simple=!!v.simple;
    }
  }catch{}
  function apply(){
    root.classList.toggle("wq-lite",simple);
    $("page-dashboard").classList.toggle("wq-custom",order.some((x,i)=>x.size!=="wide"||x.i!==i));
    order.forEach(({i,size},pos)=>{
      const el=blocks[i].el;el.style.order=pos+1;el.dataset.size=size;
    });
    document.querySelector('[data-quick="layout"]').textContent=simple?"Простой вид":"Вид";
  }
  apply();
  actions.layout=()=>{
    let draft=order.map(x=>({...x})),lite=simple;
    modal("Вид дашборда",'<div id="wq-config"></div>');
    function draw(){
      const host=$("wq-config");
      host.innerHTML='<label class="wq-row"><input type="checkbox" id="wq-simple" '+(lite?"checked":"")+'>Простой режим</label><p class="sub">В простом режиме остаются баланс, ввод, напоминания и последние операции. Аналитика сокращена. На телефоне половинные блоки компактнее.</p>'+
        draft.map(({i,size},p)=>'<div class="wq-row"><span>'+blocks[i].label+'</span><select aria-label="Размер '+blocks[i].label+'" data-size-index="'+p+'">'+
        [["wide","Целиком"],["half","Половина"],["off","Скрыть"]].map(([k,t])=>'<option value="'+k+'" '+(size===k?"selected":"")+'>'+t+'</option>').join("")+'</select>'+
        [-1,1].map(d=>'<button class="btn btn-ghost btn-sm" aria-label="'+(d<0?"Выше":"Ниже")+'" data-from="'+p+'" data-step="'+d+'" '+(!draft[p+d]?"disabled":"")+'>'+(d<0?"↑":"↓")+'</button>').join("")+'</div>').join("")+
        '<div class="wq-tools"><button class="btn btn-primary" id="wq-apply">Применить</button><button class="btn btn-ghost" id="wq-reset">Сбросить</button></div>';
      $("wq-simple").onchange=e=>lite=e.target.checked;
      host.querySelectorAll("select").forEach(s=>s.onchange=()=>draft[s.dataset.sizeIndex].size=s.value);
      host.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{
        const a=+b.dataset.from,z=a+Number(b.dataset.step);
        [draft[a],draft[z]]=[draft[z],draft[a]];draw();
      });
      $("wq-reset").onclick=()=>{draft=defaults();lite=false;draw()};
      $("wq-apply").onclick=()=>{
        order=draft;simple=lite;store("ww-view",JSON.stringify({order,simple}));apply();closeModal();
        render(activePage());window.dispatchEvent(new Event("resize"));
      };
    }
    draw();
  };
  const accounts=()=>S.accounts.filter(a=>!a.archived);
  function interval(a){
    return S.settings["remindDays_"+a.id]??(S.settings["statementDates_"+a.id]?.length||S.importBatches?.some(b=>!b.cancelledAt&&b.statement?.accountId===a.id)?7:0);
  }
  actions.remind=()=>{
    const list=accounts();
    modal("Выписки",'<p class="sub">Уведомление в колокольчике появится, когда с конца подтверждённого периода пройдёт выбранное число дней. Без подтверждённых дат напомним сразу.</p>'+
      list.map((a,i)=>'<label class="wq-row"><span>'+esc(a.name)+'</span><select id="wq-days-'+i+'">'+[0,1,7,14,30].map(n=>'<option value="'+n+'" '+(interval(a)===n?"selected":"")+'>'+(n?n+" дн.":"Выкл.")+'</option>').join("")+'</select></label>').join("")+
      (isObserver()?"":'<button class="btn btn-primary" id="wq-save">Сохранить</button>'));
    if($("wq-save")) $("wq-save").onclick=()=>{
      if(isObserver()) return;
      list.forEach((a,i)=>S.settings["remindDays_"+a.id]=Number($("wq-days-"+i).value));
      save();ww331Refresh();ww331OpenNotifs();
    };
  };
  function alerts(out){
    const today=todayStr();
    let index;
    for(const a of accounts()){
      const n=interval(a);if(!n) continue;
      index??=new Map(S.transactions.map(t=>[t.id,t]));
      const last=WalletStatements.history(a.id,index).periods.map(p=>p.to).sort().at(-1);
      const age=last?day(today)-day(last):Infinity;
      if(age<n) continue;
      out.push({key:"statement:"+encodeURIComponent(a.id).replaceAll("'","%27")+":"+(last||"new")+":"+Math.floor((last?age:day(today))/n),
        page:"statement",title:"Загрузи выписку · "+a.name,icon:"📄",level:1,sort:0,
        sub:last?"Нет подтверждения с "+plus(last,1).split("-").reverse().join("."):"Подтверди период или загрузи первую выписку"});
    }
    const pairs=WalletReview.issues(true);
    if(pairs.length) out.push({key:"pairs:"+pairs.length+":"+encodeURIComponent(pairs[0].t.id).replaceAll("'","%27"),title:"Переводы между счетами",page:"review",icon:"🔁",level:1,sort:1,sub:"Проверь совпадения · "+pairs.length});
  }
  function draft(x){
    if(isObserver()) return;
    if(!x||!Number.isFinite(x.amount)||x.amount<=0||!Number.isSafeInteger(Math.round(x.amount*100))) return toast("Проверь сумму");
    const note=x.note||"",type=x.type||"expense";
    const categoryId=x.categoryId||WalletReview.rule(note,type)?.categoryId||
      S.categories.find(c=>c.type===type&&note.toLowerCase().includes(c.name.toLowerCase()))?.id;
    openTxModal({...x,type,categoryId,quick:true,date:x.date||todayStr()});
  }
  actions.frequent=()=>{
    const groups=new Map(),active=new Set(accounts().map(a=>a.id));
    for(const t of S.transactions){
      if(t.type!=="expense"||t.transfer||t.creditId||t.splitId||t.tags?.includes("корректировка")||!active.has(t.accountId)||t.date>todayStr()||
        ["c_credit","c_tr_out"].includes(t.categoryId)||!cat(t.categoryId)) continue;
      const k=JSON.stringify([t.accountId,t.categoryId,WalletReview.merchant(t.note)||t.note||""]);
      const g=groups.get(k)||{count:0,t};g.count++;
      if(t.date>=g.t.date) g.t=t;
      groups.set(k,g);
    }
    const items=[...groups.values()].sort((a,b)=>b.count-a.count||b.t.date.localeCompare(a.t.date)).slice(0,12);
    modal("Частые покупки",'<p class="sub">Сначала самые частые покупки по продавцу, счёту и категории. Подставим последнюю сумму на сегодня.</p>'+
      (items.map(({t,count},i)=>'<button class="wq-template" data-template="'+i+'"><span>'+esc(t.note||cat(t.categoryId).name)+'<small>'+esc(acc(t.accountId).name+" · "+cat(t.categoryId).name)+" · "+count+' раз</small></span><b>'+money(t.amount)+'</b></button>').join("")||"Пока нет покупок"));
    document.querySelectorAll("[data-template]").forEach(b=>b.onclick=()=>{
      const {amount,note,categoryId,accountId,whose,sub}=items[b.dataset.template].t;
      draft({amount:+amount,note,categoryId,accountId,whose,sub});
    });
  };
  function spoken(text){
    const words="ноль один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать".split(" ");
    const nums=new Map(words.map((w,i)=>[w,i]));
    for(const [a,f] of [["двадцать тридцать сорок пятьдесят шестьдесят семьдесят восемьдесят девяносто",10],["двести триста четыреста пятьсот шестьсот семьсот восемьсот девятьсот",100]])
      a.split(" ").forEach((w,i)=>nums.set(w,(i+2)*f));
    nums.set("сто",100);nums.set("одна",1);nums.set("две",2);nums.set("полторы",1.5);
    const s=text.toLowerCase().replace(/(\d)[\s\u00a0](?=\d{3}(?!\d))/g,"$1").replace(/(\d),(\d)/g,"$1.$2");
    let sum=0,part=0,amount=0,found=false;
    for(const w of s.match(/\d+(?:\.\d+)?|[а-яё]+/g)||[]){
      if(nums.has(w)||/^\d/.test(w)){part+=nums.get(w)??Number(w);found=true}
      else if(/^тысяч/.test(w)){sum+=(part||1)*1000;part=0;found=true}
      else if(/^руб/.test(w)){amount+=sum+part;sum=part=0}
      else if(/^копе/.test(w)){amount+=part/100;part=0;break}
      else if(found) break;
    }
    return {type:/доход|зарплат|получил|зачислен|подработк|поступлен|аванс|преми[яю]/.test(s)?"income":"expense",
      amount:Math.round((amount+sum+part)*100)/100,note:text,date:plus(todayStr(),s.includes("позавчера")?-2:s.includes("вчера")?-1:0)};
  }
  actions.voice=()=>{
    const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
    modal("Голосовой ввод",'<p class="sub">Например, «Вчера продукты 850 рублей» или «Доход подработка пять тысяч». '+(Engine?"Браузер может отправить речь своему сервису распознавания.":"В этом браузере используй микрофон клавиатуры.")+'</p>'+
      (Engine?'<button class="btn btn-ghost" id="wq-mic">Начать запись</button>':"")+
      '<label class="fg">Фраза<input id="wq-phrase" autocomplete="off"></label><p role="status" id="wq-state"></p><button class="btn btn-primary" id="wq-next">Проверить операцию</button>');
    const input=$("wq-phrase"),state=$("wq-state"),mic=$("wq-mic");
    $("wq-next").onclick=()=>draft(spoken(input.value));
    if(!mic)return;
    mic.onclick=()=>{
      const rec=new Engine();rec.lang="ru-RU";rec.continuous=false;
      rec.onresult=e=>{input.value=e.results[0][0].transcript;state.textContent="Проверь фразу"};
      rec.onerror=()=>state.textContent="Не удалось распознать речь. Проверь доступ к микрофону или введи фразу.";
      const watcher=new MutationObserver(()=>{if(!mic.isConnected||!$("overlay").classList.contains("open")){watcher.disconnect();rec.abort()}});
      watcher.observe($("overlay"),{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
      rec.onend=()=>{mic.disabled=false;watcher.disconnect();if(state.textContent==="Слушаю…")state.textContent="Попробуй ещё раз"};
      try{rec.start();mic.disabled=true;state.textContent="Слушаю…"}catch{rec.onend();rec.onerror()}
    };
  };
  function receipt(text){
    const q=new URLSearchParams(text.trim().split("?").at(-1)),t=q.get("t")||"";
    if(/^\d{8}T\d{4,6}$/.test(t)&&/^\d+([.,]\d{1,2})?$/.test(q.get("s"))){
      const date=t.slice(0,4)+"-"+t.slice(4,6)+"-"+t.slice(6,8);
      if(!WalletStatements.valid(date)||!["1","2"].includes(q.get("n"))) return null;
      return {amount:Number(q.get("s").replace(",",".")),date,type:q.get("n")==="2"?"income":"expense",note:q.get("n")==="2"?"Возврат по чеку":"Покупка по чеку"};
    }
    const m=text.match(/(?:итог(?:о)?|к\s*оплате|сумма чека)(?![а-я])[^\d\n]{0,16}\s*(\d[\d ]*(?:[.,]\d{2})?)/i);
    if(!m)return null;
    const d=text.match(/(\d\d)[.\/-](\d\d)[.\/-](20\d\d)/);
    const date=d&&[d[3],d[2],d[1]].join("-");
    return {amount:Number(m[1].replace(/ /g,"").replace(",",".")),date:WalletStatements.valid(date)?date:undefined,note:"Покупка по чеку"};
  }
  const base=new URL("./js/scan/",document.baseURI).href;
  function load(name){
    return new Promise((ok,fail)=>{
      const s=document.createElement("script");s.src=base+name;s.onload=ok;s.onerror=fail;document.head.append(s);
    });
  }
  async function scan(file,state){
    if(file.size>25000000)throw Error();
    const img=new Image(),url=URL.createObjectURL(file);
    try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
    function renderImage(max){
      const k=Math.min(1,max/Math.max(img.width,img.height));
      canvas.width=Math.round(img.width*k);canvas.height=Math.round(img.height*k);
      ctx.fillStyle="white";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    }
    renderImage(1400);
    if(!window.jsQR) await load("jsQR.js");
    const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
    const qr=jsQR(data,width,height);
    if(qr&&receipt(qr.data))return qr.data;
    if(!state.isConnected)return "";
    state.textContent="Читаю текст чека… При первом запуске загрузится языковая модель.";
    if(!window.Tesseract)await load("tesseract.min.js");
    renderImage(2400);
    const worker=await Tesseract.createWorker("rus",1,{workerPath:base+"worker.min.js",langPath:base.slice(0,-1),corePath:base+"tesseract-core-lstm.wasm.js",workerBlobURL:false,errorHandler:()=>{}});
    try{return (await worker.recognize(canvas)).data.text}finally{await worker.terminate()}
  }
  actions.receipt=()=>{
    modal("Чек или QR-код",'<p class="sub">Сфотографируй чек целиком или выбери снимок QR-кода. Фото обрабатывается на устройстве. Ищем итог и дату. Если даты нет, подставим сегодня.</p>'+
      '<label class="fg">Фото чека<input type="file" id="wq-file" accept="image/*"></label><p id="wq-state" role="status"></p>'+
      '<label class="fg">Текст чека или данные QR<textarea id="wq-text" rows="4" placeholder="ИТОГО 450,00"></textarea></label>'+
      '<button class="btn btn-primary" id="wq-next">Проверить операцию</button>');
    const file=$("wq-file"),input=$("wq-text"),state=$("wq-state"),next=$("wq-next");
    file.onchange=async()=>{
      if(!file.files[0])return;
      input.value="";next.disabled=file.disabled=true;state.textContent="Ищу QR-код…";
      try{
        let timer;
        try{
          input.value=await Promise.race([scan(file.files[0],state),new Promise((_,fail)=>{timer=setTimeout(fail,90000)})]);
        }finally{clearTimeout(timer)}
        state.textContent=receipt(input.value)?"Данные найдены. Проверь их перед сохранением.":"Не вижу итога. Уточни текст или выбери другой снимок.";
      }catch{state.textContent="Проверь формат снимка и подключение для первой загрузки. Можно вставить текст вручную."}
      finally{next.disabled=file.disabled=false}
    };
    next.onclick=()=>draft(receipt(input.value));
  };
  document.addEventListener("click",e=>{
    const key=e.target.closest("[data-quick]")?.dataset.quick;
    if(Object.hasOwn(actions,key))actions[key]();
  });
  return {alerts,spoken,receipt,scan};
})();
