import T,{F} from "./questions.js";
import HTML from "./page.js";
const norm=t=>String(t).toLowerCase().replace(/ё/g,"е").replace(/[^a-zа-я0-9]/g,"");
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(c[j-1]+1,p[j]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
const ok=(g,a)=>a.split("|").some(x=>{const u=norm(g),v=norm(x);return u===v||(v.length>5&&!/\d/.test(v)&&dist(u,v)<=1)});
const fresh=()=>({p:[],phase:"lobby",round:0,used:[],themes:[],done:[],turn:0,cur:null,msg:""});
export class Room{
  constructor(state){this.st=state;this.ws=new Map();state.blockConcurrencyWhile(async()=>{this.s=await state.storage.get("s")||fresh();if(this.s.phase==="answer")this.arm()})}
  async fetch(){const[c,s]=Object.values(new WebSocketPair());s.accept();this.ws.set(s,null);
    s.addEventListener("message",e=>{try{this.on(s,JSON.parse(e.data))}catch(x){}});
    s.addEventListener("close",()=>this.ws.delete(s));
    return new Response(null,{status:101,webSocket:c})}
  spin(){const s=this.s;s.round++;const free=T.map((_,i)=>i).filter(i=>!s.used.includes(i)).sort(()=>Math.random()-.5);
    s.themes=free.slice(0,4);s.used.push(...s.themes);s.done=[];s.cat=Math.floor(Math.random()*20);s.phase="spin"}
  arm(){clearTimeout(this.t);this.t=setTimeout(()=>{this.judge("");this.send()},Math.max(0,this.s.cur.end-Date.now()))}
  judge(text){const s=this.s,c=s.cur,p=s.p[c.who],a=T[c.t][c.j+1][1];clearTimeout(this.t);
    if(text&&ok(text,a)){p.score+=c.v;s.turn=c.who;s.phase="show";s.msg=p.name+": верно, +"+c.v}
    else{p.score-=c.v;c.out.push(c.who);s.msg=p.name+": мимо, −"+c.v;s.phase=c.out.length+c.pass.length>=s.p.length?"show":"buzz"}}
  on(w,m){const s=this.s;
    if(m.a==="join"){let i=s.p.findIndex(p=>p.id===m.id);
      if(i<0&&s.phase==="lobby"&&s.p.length<3&&m.name){s.p.push({id:String(m.id),name:String(m.name).slice(0,14),score:0});i=s.p.length-1}
      this.ws.set(w,String(m.id));return this.send()}
    const me=s.p.findIndex(p=>p.id===this.ws.get(w));if(me<0)return;const c=s.cur;
    if(m.a==="start"&&s.phase==="lobby"&&s.p.length>1)this.spin();
    else if(m.a==="go"&&s.phase==="spin")s.phase="board";
    else if(m.a==="pick"&&s.phase==="board"&&me===s.turn&&Number.isInteger(m.k)&&m.k>=0&&m.k<20&&!s.done.includes(m.k)){
      const j=m.k%5,cat=m.k===s.cat;s.done.push(m.k);s.cur={t:s.themes[m.k/5|0],j,v:(j+1)*100*s.round*(cat?2:1),out:[],pass:[]};s.phase="buzz";s.msg=cat?"Кот в мешке! Очки удвоены":""}
    else if(m.a==="buzz"&&s.phase==="buzz"&&!c.out.includes(me)&&!c.pass.includes(me)){c.who=me;c.end=Date.now()+30000;s.phase="answer";this.arm()}
    else if(m.a==="pass"&&s.phase==="buzz"&&!c.out.includes(me)&&!c.pass.includes(me)){c.pass.push(me);if(c.out.length+c.pass.length>=s.p.length){s.phase="show";s.msg="Никто не ответил"}}
    else if(m.a==="answer"&&s.phase==="answer"&&me===c.who)this.judge(String(m.text).slice(0,60));
    else if(m.a==="appeal"&&s.phase==="show"&&c.out.includes(me)){s.p[me].score+=2*c.v;c.out=c.out.filter(x=>x!==me);s.msg=s.p[me].name+": ответ засчитан"}
    else if(m.a==="next"&&s.phase==="show"){if(s.done.length<20)s.phase="board";else if(s.round<3){s.turn=s.p.indexOf([...s.p].sort((a,b)=>a.score-b.score)[0]);this.spin()}else{s.f=Math.floor(Math.random()*F.length);s.bet={};s.ans={};s.right={};s.phase="fspin"}}
    else if(m.a==="tobet"&&s.phase==="fspin")s.phase="bet";
    else if(m.a==="bet"&&s.phase==="bet"&&!(me in s.bet)){const n=Math.floor(Number(m.text)),max=Math.max(500,s.p[me].score);if(!(n>=0&&n<=max))return;s.bet[me]=n;if(Object.keys(s.bet).length===s.p.length)s.phase="final"}
    else if(m.a==="answer"&&s.phase==="final"&&!(me in s.ans)&&String(m.text).trim()){s.ans[me]=String(m.text).slice(0,60);if(Object.keys(s.ans).length===s.p.length){s.p.forEach((p,i)=>{s.right[i]=ok(s.ans[i],F[s.f][1][1]);p.score+=s.right[i]?s.bet[i]:-s.bet[i]});s.phase="end"}}
    else if(m.a==="appeal"&&s.phase==="end"&&s.right[me]===false){s.right[me]=true;s.p[me].score+=2*s.bet[me]}
    else if(m.a==="reset")this.s=fresh();
    else return;
    this.send()}
  send(){const s=this.s,c=s.cur,q=c&&T[c.t][c.j+1];this.st.storage.put("s",s);
    for(const[w,id]of this.ws){const me=s.p.findIndex(p=>p.id===id);
      try{w.send(JSON.stringify({me,phase:s.phase,round:s.round,turn:s.turn,msg:s.msg,done:s.done,
        p:s.p.map(p=>({name:p.name,score:p.score})),
        fin:s.phase.match(/^(fspin|bet|final|end)$/)&&{names:F.map(x=>x[0]),theme:F[s.f][0],q:s.phase==="final"||s.phase==="end"?F[s.f][1][0]:null,sent:Object.keys(s.phase==="bet"?s.bet:s.ans).map(Number),
          res:s.phase==="end"?{a:F[s.f][1][1].split("|")[0],bet:s.bet,ans:s.ans,right:s.right}:null},themes:s.themes.map(i=>T[i][0]),
        cur:c&&{theme:T[c.t][0],v:c.v,q:q[0],who:c.who,out:c.out,pass:c.pass,a:s.phase==="show"?q[1].split("|")[0]:null}}))}catch(x){this.ws.delete(w)}}}
}
export default{fetch(req,env){const u=new URL(req.url).pathname;
  if(u==="/ws")return env.ROOM.get(env.ROOM.idFromName("main")).fetch(req);
  if(u==="/m.json")return Response.json({name:"Свояк",short_name:"Свояк",start_url:"/",display:"standalone",background_color:"#171345",theme_color:"#171345",icons:[{src:"/i.svg",sizes:"any",type:"image/svg+xml"}]});
  if(u==="/i.svg")return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#171345"/><text x="50" y="72" font-size="62" text-anchor="middle" fill="#ffd24a">С</text></svg>',{headers:{"content-type":"image/svg+xml"}});
  return new Response(HTML,{headers:{"content-type":"text/html;charset=utf-8"}})}}
