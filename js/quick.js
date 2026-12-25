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
    ["Планирование","#plan-stats"],["Динамика","#ww43-card"],["Платежи и категории","#dash-upcoming"],["Последние операции","#dash-recent"],["К оплате","#dash-due"]
  ].map(([label,selector],i)=>{
    let el=document.querySelector("#page-dashboard "+selector);
    while(el.parentElement!==$("page-dashboard"))el=el.parentElement;
    el.dataset.block=i;
    return {el,label};
  });
  const initial=[0,1,7,2,3,4,5,6];
  const defaults=()=>initial.map(i=>({i,size:"wide"}));
  const dash=$("page-dashboard"),mobile=matchMedia("(max-width:850px)");
  const widths=["quarter","half","three","wide"];
  const viewKey=()=>mobile.matches?"ww-view-phone":"ww-view-desktop";
  let order,simple,finishEdit;
  function restore(){
    order=defaults();simple=false;
    try{
      const v=JSON.parse(localStorage.getItem(viewKey())||localStorage.getItem("ww-view"));
      if(v?.order.length===7)v.order.splice(v.order.findIndex(x=>x.i===1)+1,0,{i:7,size:"wide"});
      if(v?.order.length===blocks.length&&new Set(v.order.map(x=>x.i)).size===blocks.length&&v.order.every(x=>Number.isInteger(x.i)&&blocks[x.i]&&[...widths,"off"].includes(x.size))){
        order=v.order;simple=!!v.simple;
      }
    }catch{}
    apply();
  }
  function apply(){
    root.classList.toggle("wq-lite",simple);
    dash.classList.toggle("wq-custom",order.some((x,i)=>x.size!=="wide"||x.i!==initial[i]));
    order.forEach(({i,size},pos)=>{
      const el=blocks[i].el;el.style.order=pos+1;el.dataset.size=size;
    });
    dash.querySelector('[data-quick="layout"]').textContent="Редактировать";
  }
  restore();
  mobile.addEventListener("change",()=>{finishEdit?.();restore()});
  actions.layout=()=>{
    if(finishEdit)return;
    const before=JSON.stringify({order,simple}),key=viewKey();
    const host=document.createElement("section");
    host.id="wq-config";
    host.innerHTML=`<div class="wq-toolbar">
      <strong>Дашборд</strong><button class="btn btn-ghost btn-sm" id="wq-cancel">Отмена</button>
      <button class="btn btn-primary btn-sm" id="wq-apply">Готово</button></div>
      <p class="sub">Перетащи блок за заголовок. Потяни за правый нижний угол, чтобы изменить размер. Изменения сохраняются автоматически.</p>
      <div class="wq-tools"><label><input type="checkbox" id="wq-simple"> Простой режим</label>
      <button class="btn btn-ghost btn-sm" id="wq-reset">Сбросить</button></div>
      <div id="wq-board"></div>`;
    dash.classList.add("wq-edit");
    dash.prepend(host);
    const board=$("wq-board"),lite=$("wq-simple");
    const boxes=blocks.map(({el,label},i)=>{
      const marker=document.createComment("dashboard-"+i);
      el.before(marker);
      const box=document.createElement("article");
      box.className="wq-box";box.dataset.item=i;
      box.innerHTML=`<button class="wq-grab" aria-label="Переместить · ${label}" title="Перетащи или используй стрелки клавиатуры"><svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor">${[4,11,18].map(y=>'<circle cx="4" cy="'+y+'" r="1.8"/><circle cx="11" cy="'+y+'" r="1.8"/>').join("")}</svg>${label}</button>
        <div class="wq-preview" inert></div>
        <div class="wq-options"><select aria-label="Размер · ${label}" data-size-index="${i}"></select>
        <button class="btn btn-ghost btn-sm wq-hide"></button></div>
        <span class="wq-resize" title="Потяни для изменения размера"></span>`;
      board.append(box);box.querySelector(".wq-preview").append(el);
      const select=box.querySelector("select"),hide=box.querySelector(".wq-hide");
      const item=()=>order.find(x=>x.i===i);
      const sizes=mobile.matches?["half","wide"]:widths;
      select.innerHTML=sizes.map(s=>'<option value="'+s+'">'+(mobile.matches?(s==="wide"?"Полный":"Компактный"):(widths.indexOf(s)+1)*25+"%")+'</option>').join("");
      select.onchange=()=>{item().size=select.value;update()};
      hide.onclick=()=>{item().size=item().size==="off"?"wide":"off";update()};
      box.querySelector(".wq-grab").onkeydown=e=>{
        const d=({ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1})[e.key];
        if(!d)return;
        e.preventDefault();e.stopPropagation();
        const pos=order.indexOf(item());
        if(order[pos+d]){move(pos,pos+d);box.scrollIntoView({block:"nearest"})}
      };
      return {box,marker,select,hide};
    });
    function update(save=true){
      lite.checked=simple;
      order.forEach(({i,size},pos)=>{
        const {box,select,hide}=boxes[i],off=size==="off";
        box.style.order=pos;box.dataset.width=size;
        box.hidden=simple&&![0,1,6,7].includes(i);
        select.disabled=off;select.value=off?"wide":size;
        hide.textContent=off?"Вернуть":"Скрыть";
      });
      if(save)store(key,JSON.stringify({order,simple}));
    }
    function move(a,b){order.splice(b,0,order.splice(a,1)[0]);update()}
    lite.onchange=()=>{simple=lite.checked;update()};
    $("wq-reset").onclick=()=>{simple=false;order=defaults();update()};
    update(false);
    let drag;
    function target(){
      const over=document.elementFromPoint(drag.x,drag.y)?.closest(".wq-box");
      board.querySelector(".wq-over")?.classList.remove("wq-over");
      drag.over=over!==drag.box?over:null;
      if(drag.over)drag.over.classList.add("wq-over");
    }
    function scroll(){
      if(!drag||drag.resize)return;
      const speed=drag.y<90?-12:drag.y>innerHeight-90?12:0;
      if(speed){window.scrollBy(0,speed);target()}
      drag.raf=requestAnimationFrame(scroll);
    }
    board.onpointerdown=e=>{
      const handle=e.target.closest(".wq-grab,.wq-resize");
      if(!handle||e.button!==0||drag)return;
      const box=handle.closest(".wq-box"),i=+box.dataset.item;
      const item=order.find(x=>x.i===i);
      drag={box,id:e.pointerId,item,resize:handle.classList.contains("wq-resize"),start:e.clientY,
        x:e.clientX,y:e.clientY,old:item.size,left:box.getBoundingClientRect().left};
      board.setPointerCapture(e.pointerId);
      box.classList.add("wq-moving");
      if(!drag.resize){
        const ghost=document.createElement("div");ghost.className="wq-ghost";ghost.textContent=blocks[i].label;
        document.body.append(ghost);drag.ghost=ghost;position(e);scroll();
      }
    };
    function position(e){
      if(!drag||drag.id!==e.pointerId)return;
      drag.x=e.clientX;drag.y=e.clientY;
      if(drag.resize){
        const dy=e.clientY-drag.start;
        const span=Math.round(4*(e.clientX-drag.left)/board.clientWidth);
        drag.item.size=mobile.matches?(Math.abs(dy)<8?drag.old:dy>0?"wide":"half"):widths[Math.max(1,Math.min(span,4))-1];
        update(false);
      }else{
        drag.ghost.style.transform="translate("+e.clientX+"px,"+e.clientY+"px) translate(-50%,-115%)";
        target();
      }
    }
    board.onpointermove=position;
    function release(commit){
      if(!drag)return;
      const d=drag;drag=null;
      cancelAnimationFrame(d.raf);d.ghost?.remove();
      d.box.classList.remove("wq-moving");d.over?.classList.remove("wq-over");
      if(d.resize){if(!commit)d.item.size=d.old;update(commit)}
      else if(commit&&d.over)move(order.indexOf(d.item),order.findIndex(x=>x.i===+d.over.dataset.item));
    }
    board.onpointerup=e=>{if(e.pointerId===drag?.id)release(true)};
    board.onpointercancel=board.onlostpointercapture=e=>{if(e.pointerId===drag?.id)release(false)};
    const watcher=new MutationObserver(()=>{if(!dash.classList.contains("active"))finishEdit?.()});
    watcher.observe(dash,{attributes:true,attributeFilter:["class"]});
    const escape=e=>{if(e.key==="Escape"&&!$("overlay").classList.contains("open"))finishEdit?.(true)};
    document.addEventListener("keydown",escape);
    finishEdit=(cancel=false)=>{
      release(false);watcher.disconnect();document.removeEventListener("keydown",escape);
      if(cancel){({order,simple}=JSON.parse(before));store(key,before)}
      boxes.forEach(({marker},i)=>marker.replaceWith(blocks[i].el));
      host.remove();dash.classList.remove("wq-edit");finishEdit=null;apply();
      if(activePage()==="dashboard"){
        render("dashboard");window.dispatchEvent(new Event("resize"));window.scrollTo(0,0);
      }
    };
    $("wq-apply").onclick=()=>finishEdit();
    $("wq-cancel").onclick=()=>finishEdit(true);
    window.scrollTo(0,0);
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
    modal("Чек или QR-код",`
      <div id="wq-camera" hidden>
        <video muted playsinline autoplay aria-label="Камера для чека"></video>
        <div class="wq-tools"><button class="btn btn-primary" id="wq-photo" disabled>Снять чек</button>
        <button class="btn btn-ghost" id="wq-stop">Выключить</button></div>
      </div>
      <button id="wq-start" class="btn btn-primary">Включить камеру</button>
      <p role="status" id="wq-state">Наведи камеру на QR-код кассового чека. Для бумажного чека без кода нажми «Снять чек».</p>
      <div id="wq-alternate">
        <label class="fg">Выбрать снимок<input type="file" id="wq-file" accept="image/*"></label>
        <p class="sub">Снимок обрабатывается на устройстве. Ищем итог и дату. Если даты нет, подставим сегодня.</p>
        <label class="fg">Текст чека или данные QR<textarea id="wq-text" rows="3" placeholder="ИТОГО 450,00"></textarea></label>
        <button class="btn btn-primary" id="wq-next">Проверить операцию</button>
      </div>`);
    const file=$("wq-file"),input=$("wq-text"),state=$("wq-state"),next=$("wq-next");
    const start=$("wq-start"),photo=$("wq-photo"),panel=$("wq-camera"),video=panel.querySelector("video"),alternate=$("wq-alternate");
    const current=()=>panel.isConnected&&$("overlay").classList.contains("open");
    let stream,session=0,timer;
    function stop(){
      session++;clearTimeout(timer);
      stream?.getTracks().forEach(t=>t.stop());stream=null;
      video.srcObject=null;panel.hidden=true;start.hidden=alternate.hidden=false;photo.disabled=true;
    }
    function pause(){
      if(panel.hidden)return;
      stop();state.textContent="Камера выключена.";
    }
    const observer=new MutationObserver(()=>{
      if(current())return;
      stop();observer.disconnect();
      window.removeEventListener("pagehide",pause);
      document.removeEventListener("visibilitychange",visibility);
    });
    function visibility(){if(document.hidden)pause()}
    observer.observe($("overlay"),{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
    window.addEventListener("pagehide",pause);
    document.addEventListener("visibilitychange",visibility);
    $("wq-stop").onclick=pause;
    async function read(image){
      input.value="";next.disabled=file.disabled=start.disabled=true;state.textContent="Ищу QR-код…";
      let timeout;
      try{
        input.value=await Promise.race([scan(image,state),new Promise((_,fail)=>{timeout=setTimeout(fail,90000)})]);
        state.textContent=receipt(input.value)?"Данные найдены. Проверь их перед сохранением.":"Не вижу итога. Уточни текст или выбери другой снимок.";
      }catch{state.textContent="Проверь формат снимка и подключение для первой загрузки. Можно вставить текст вручную."}
      finally{clearTimeout(timeout);next.disabled=file.disabled=start.disabled=false}
    }
    file.onchange=()=>{if(file.files[0])read(file.files[0])};
    next.onclick=()=>draft(receipt(input.value));
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});
    function frame(limit){
      const k=Math.min(1,limit/Math.max(video.videoWidth,video.videoHeight));
      canvas.width=Math.round(video.videoWidth*k);canvas.height=Math.round(video.videoHeight*k);
      ctx.drawImage(video,0,0,canvas.width,canvas.height);
    }
    photo.onclick=()=>{
      if(!video.videoWidth)return;
      frame(2400);stop();start.disabled=file.disabled=next.disabled=true;
      canvas.toBlob(blob=>{
        if(!current())return;
        if(blob)read(blob);
        else{start.disabled=file.disabled=next.disabled=false;state.textContent="Не удалось снять чек. Попробуй снова."}
      },"image/jpeg",.95);
    };
    start.onclick=async()=>{
      if(!navigator.mediaDevices?.getUserMedia){
        state.textContent="Камера недоступна. Открой приложение в Safari или Chrome по HTTPS либо выбери снимок.";
        return;
      }
      const token=++session,live=()=>token===session&&current();
      panel.hidden=false;start.hidden=alternate.hidden=true;
      state.textContent="Разреши доступ к камере в браузере.";
      try{
        const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
        if(!live()){media.getTracks().forEach(t=>t.stop());return}
        stream=media;
        stream.getVideoTracks()[0].onended=()=>{if(live())pause()};
        video.srcObject=media;await video.play();
        if(!live())return;
        photo.disabled=false;
        state.textContent="Наведи камеру на QR-код. Он считается автоматически.";
        if(!window.jsQR)await load("jsQR.js");
        function detect(){
          if(!live())return;
          if(video.readyState>=2&&video.videoWidth){
            frame(960);
            const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
            const qr=jsQR(data,width,height,{inversionAttempts:"dontInvert"});
            if(qr){
              const value=/[?&]s=|^s=/.test(qr.data)&&receipt(qr.data);
              if(value?.amount>0){
                stop();input.value=qr.data;
                state.textContent="QR-код распознан. Проверь операцию.";
                draft(value);return;
              }
              state.textContent="Нужен QR-код с суммой и датой на кассовом чеке.";
            }
          }
          timer=setTimeout(detect,240);
        }
        detect();
      }catch(e){
        if(!live())return;
        stop();state.textContent=e.name==="NotAllowedError"?"Доступ к камере закрыт. Разреши его в настройках сайта или выбери снимок.":"Не удалось запустить сканер. Проверь камеру и подключение или выбери снимок.";
      }
    };
  };
  document.addEventListener("click",e=>{
    const key=e.target.closest("[data-quick]")?.dataset.quick;
    if(Object.hasOwn(actions,key))actions[key]();
  });
  return {alerts,spoken,receipt,scan};
})();
