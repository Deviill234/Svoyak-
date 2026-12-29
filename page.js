export default `<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="theme-color" content="#171345">
<link rel="manifest" href="/m.json"><title>Свояк</title><style>
*{box-sizing:border-box}body{margin:0;background:#171345;color:#f4f2ff;font:17px/1.4 system-ui,sans-serif;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
main{max-width:520px;margin:auto;padding:14px;text-align:center}
button,input{font:inherit;width:100%;border:0;border-radius:12px;padding:14px;margin-top:8px}
button{background:#ffd24a;color:#1c1600;font-weight:700}button:disabled{opacity:.25}
.alt{background:#332c7a;color:#fff}.big{height:190px;border-radius:50%;width:190px;background:#ff4f7b;color:#fff;font-size:2rem}
.s{display:flex;gap:6px}.s div{flex:1;background:#262063;border-radius:10px;padding:6px;overflow:hidden}.s b{display:block;font-size:1.4rem}.s .t{outline:2px solid #ffd24a}
.q{background:#2b2472;border-radius:16px;padding:26px 14px;margin:12px 0;font-size:1.35rem}
.r{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}.r button{padding:13px 0;font-size:.9rem}
.spin div{background:#2b2472;border-radius:12px;padding:14px;margin:8px 0;animation:r .5s both}
@keyframes r{from{transform:rotateX(90deg)}}@media(prefers-reduced-motion:reduce){.spin div{animation:none}}
</style></head><body><main id="m">Подключаемся…</main><script>
let ws,S,id;const m=document.getElementById("m");
try{id=localStorage.getItem("id");if(!id){id=Math.random().toString(36).slice(2);localStorage.setItem("id",id)}}catch(e){id=Math.random().toString(36).slice(2)}
const send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));
function connect(){ws=new WebSocket(location.origin.replace("http","ws")+"/ws");
ws.onopen=()=>send({a:"join",id});ws.onmessage=e=>{S=JSON.parse(e.data);draw()};ws.onclose=()=>setTimeout(connect,1000)}
const esc=t=>String(t).replace(/[&<>"]/g,c=>"&#"+c.charCodeAt(0)+";");
const btn=(t,o,c,d)=>"<button class='"+(c||"")+"' data-o='"+JSON.stringify(o)+"' "+(d?"disabled":"")+">"+t+"</button>";
let last="";
function draw(){const s=S,c=s.cur,me=s.me,old=document.getElementById("g"),typed=old&&last===s.phase?old.value:"";
let h="<div class='s'>"+s.p.map((p,i)=>"<div class='"+(i===s.turn?"t":"")+"'>"+esc(p.name)+"<b>"+p.score+"</b></div>").join("")+"</div>";
const name=i=>esc(s.p[i].name);
if(s.phase==="lobby"){h="<h1>Свояк на троих</h1><p>В игре: "+(s.p.map(p=>esc(p.name)).join(", ")||"пока никого")+"</p>"+(me<0?"<input id='n' maxlength='14' placeholder='Твоё имя'><button id='j'>Войти</button>":btn("Начать игру",{a:"start"},"",s.p.length<2))}
else if(me<0)h+="<p>Игра уже идёт, мест нет.</p>";
else if(s.phase==="spin")h+="<h2>Раунд "+s.round+": рулетка тем</h2><div class='spin'>"+s.themes.map((t,i)=>"<div style='animation-delay:"+(last==="spin"?0:i*.7)+"s'>"+t+"</div>").join("")+"</div>"+btn("Играть",{a:"go"});
else if(s.phase==="board")h+="<p>"+(s.turn===me?"Выбирай вопрос":"Выбирает "+name(s.turn))+"</p>"+s.themes.map((t,i)=>"<h3>"+t+"</h3><div class='r'>"+[0,1,2,3,4].map(j=>btn((j+1)*100*s.round,{a:"pick",k:i*5+j},"",s.turn!==me||s.done.includes(i*5+j))).join("")+"</div>").join("");
else if(s.phase==="fspin")h+="<h2>Финал: рулетка</h2><div class='q' id='w'>"+s.fin.theme+"</div>"+btn("Делать ставки",{a:"tobet"});
else if(s.phase==="bet"||s.phase==="final"){const bet=s.phase==="bet";h+="<p>Финал: "+s.fin.theme+"</p>"+(bet?"":"<div class='q'>"+s.fin.q+"</div>")+(s.fin.sent.includes(me)?"<p>Принято, ждём остальных</p>":"<input id='g' autocomplete='off' "+(bet?"inputmode='numeric' placeholder='Ставка от 0 до "+Math.max(500,s.p[me].score)+"'":"placeholder='Твой ответ'")+"><button id='a'>"+(bet?"Поставить":"Ответить")+"</button>")}
else if(s.phase==="end"){const max=Math.max(...s.p.map(p=>p.score)),r=s.fin.res;h+="<h1>Победа: "+s.p.filter(p=>p.score===max).map(p=>esc(p.name)).join(", ")+"</h1><p>"+s.fin.q+"</p><h2>Ответ: "+r.a+"</h2>"+s.p.map((p,i)=>"<p>"+esc(p.name)+": «"+esc(r.ans[i])+"», ставка "+r.bet[i]+(r.right[i]?", верно":", мимо")+"</p>").join("")+(r.right[me]===false?btn("Мой ответ был верный",{a:"appeal"},"alt"):"")}
else{h+="<p>"+c.theme+", "+c.v+"</p><div class='q'>"+c.q+"</div><p>"+esc(s.msg)+"</p>";
if(s.phase==="buzz"){const no=c.out.includes(me)||c.pass.includes(me);h+=btn("ЖМИ",{a:"buzz"},"big",no)+btn("Пас",{a:"pass"},"alt",no)}
else if(s.phase==="answer")h+=c.who===me?"<input id='g' placeholder='Ответ, 30 секунд' autocomplete='off'><button id='a'>Ответить</button>":"<h2>Отвечает "+name(c.who)+"</h2>";
else h+="<h2>Ответ: "+c.a+"</h2>"+(c.out.includes(me)?btn("Мой ответ был верный",{a:"appeal"},"alt"):"")+btn("Дальше",{a:"next"})}
if(s.phase!=="lobby"&&me>=0)h+=btn(s.phase==="end"?"Новая игра":"Сбросить игру",{a:"reset"},"alt");
m.innerHTML=h;const W=document.getElementById("w");if(W&&last!==s.phase){let n=0;const t=setInterval(()=>{W.textContent=++n<20?s.fin.names[n%s.fin.names.length]:s.fin.theme;if(n>=20)clearInterval(t)},120)}
last=s.phase;
m.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const o=JSON.parse(b.dataset.o);if(o.a==="reset"&&!b.dataset.sure){b.dataset.sure=1;b.textContent="Нажми ещё раз";return}send(o)});
const j=document.getElementById("j");if(j)j.onclick=()=>{const v=document.getElementById("n").value.trim();if(v)send({a:"join",id,name:v})};
const g=document.getElementById("g");if(g){g.value=typed;g.focus();const go=()=>send({a:s.phase==="bet"?"bet":"answer",text:g.value});document.getElementById("a").onclick=go;g.onkeydown=e=>{if(e.key==="Enter")go()}}}
connect();
</script></body></html>`;
