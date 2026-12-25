const app=document.getElementById('app');
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const TESTS=window.TESTS.map(t=>{let c=0;const rows=[];t.raw.split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l[0]=='#'){c=+l.slice(1);return}const [w,m]=l.split('|');rows.push([w.replace(/^\*/,''),m,c,w[0]=='*'])});return {...t,rows}});
let name=read('name',''),queue=read('queue',[]),results=null,online=true,Q,i,score,wrong,label,T,run=0;

const api=(path,opt={})=>fetch(DB.url+'/rest/v1/'+path,{...opt,headers:{apikey:DB.key,'Content-Type':'application/json',...opt.headers}}).then(r=>{if(!r.ok&&r.status!=409)throw r.status;return r});
let sending=false;
async function sync(){if(sending)return;sending=true;
 try{while(queue.length){await api('attempts',{method:'POST',body:JSON.stringify(queue[0]),headers:{Prefer:'return=minimal'}});queue.shift();write('queue',queue)}
  results=await (await api('attempts?select=player,test,score,total,created_at&order=created_at.desc&limit=50')).json();online=true}
 catch(e){online=false}
 sending=false;drawResults()}
setInterval(()=>{if(!document.hidden)sync()},5000);
addEventListener('online',sync);

function drawResults(){const box=document.getElementById('live');if(!box)return;box.textContent='';
 if(!online)box.append(el('div','இணைப்பு இல்லை. மதிப்பெண் இந்தக் கருவியில் காத்திருக்கிறது, மீண்டும் முயல்கிறது.','m'));
 if(!results)return;
 if(!results.length)box.append(el('div','இன்னும் யாரும் தேர்வு எழுதவில்லை.','m'));
 results.forEach(r=>{const d=el('div',null,'row');const when=new Date(r.created_at).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
  const left=el('span',r.player);left.append(el('div',r.test+' · '+when,'m'));d.append(left,el('b',r.score+' / '+r.total));box.append(d)})}

function tile(title,sub,n,fn){const b=el('button',title,'tile c'+n%4);b.append(el('small',sub));b.onclick=fn;return b}
function section(title,items){app.append(el('h2',title));const g=el('div',null,'grid');items.forEach(x=>g.append(x));app.append(g)}
function show(){run++;app.textContent='';scrollTo(0,0)}

function ask_name(){show();app.append(el('h2','உங்கள் பெயர்'),el('div','இந்தப் பெயரும் மதிப்பெண்ணும் இந்த link வைத்திருக்கும் அனைவருக்கும் தெரியும்.','m'));
 const f=el('form'),n=el('input'),b=el('button','தொடங்கு');n.maxLength=30;n.required=true;n.value=name;n.setAttribute('aria-label','பெயர்');
 f.onsubmit=e=>{e.preventDefault();if(!n.value.trim())return;name=n.value.trim();write('name',name);home()};f.append(n,b);app.append(f)}

function home(){if(!name)return ask_name();show();
 const who=el('div','வணக்கம், '+name+'. (பெயர் மாற்ற இங்கே தொடவும்)','m');who.onclick=ask_name;app.append(who);
 section('தேர்வுத் தொகுப்புகள்',TESTS.map((t,n)=>tile(t.name,t.rows.length+' சொற்கள்',n,()=>open_test(t))));
 app.append(el('h2','நேரலை முடிவுகள்'));const l=el('div');l.id='live';app.append(l);drawResults();sync()}

function open_test(t){show();T=t;app.append(el('h2',t.name));
 const parts=[];for(let s=0;s<t.rows.length;s+=50)parts.push(t.rows.slice(s,s+50));
 if(parts.length>1&&parts.at(-1).length<25){const x=parts.pop();parts[parts.length-1]=parts.at(-1).concat(x)}
 section('Test series',parts.map((p,n)=>tile('Test '+(n+1),p.length+' கேள்விகள்',n,()=>start(p,'Test '+(n+1)))));
 const classes=[...new Set(t.rows.map(r=>r[2]))].filter(Boolean);
 if(classes.length)section('வகுப்பு வாரியாக',classes.map((c,n)=>{const p=t.rows.filter(r=>r[2]==c);return tile(c+'-ஆம் வகுப்பு',p.length+' கேள்விகள்',n+1,()=>start(p,c+'-ஆம் வகுப்பு'))}));
 const hl=t.rows.filter(r=>r[3]);if(hl.length)section('சிறப்பு',[tile('முக்கியச் சொற்கள்',hl.length+' கேள்விகள்',3,()=>start(hl,'முக்கியச் சொற்கள்'))])}

function start(p,l){Q=shuf(p.slice());label=l;i=0;score=0;wrong=[];ask()}
function ask(){show();const me=run,r=Q[i];
 const bar=el('div',null,'bar'),fill=el('i');fill.style.width=(i/Q.length*100)+'%';bar.append(fill);
 const card=el('div',null,'q');card.append(el('strong',r[0]),el('div','பொருள் என்ன?','m'));
 app.append(bar,el('div',`${label} · கேள்வி ${i+1} / ${Q.length} · சரி ${score}`,'m'),card);
 const valid=new Set(T.rows.filter(x=>x[0]==r[0]).map(x=>x[1]));
 const others=shuf([...new Set(T.rows.map(x=>x[1]))].filter(m=>!valid.has(m))).slice(0,3);
 const fb=el('div',null,'fb');fb.setAttribute('role','status');
 const bs=shuf([r[1],...others]).map((m,n)=>{const b=el('button',m,'opt c'+n);b.onclick=()=>{const good=m==r[1];
   bs.forEach(x=>{x.disabled=true;x.classList.add(x.textContent==r[1]?'ok':x==b?'no':'dim')});
   if(good)score++;else wrong.push(r);
   fb.textContent=(good?'சரி! ':'தவறு. ')+'சரியான விடை: '+r[1];
   setTimeout(()=>{if(me!=run)return;++i<Q.length?ask():end()},good?1100:2500)};app.append(b);return b});
 app.append(fb)}

function end(){show();
 queue.push({id:crypto.randomUUID(),player:name,test:T.name+' · '+label,score,total:Q.length});write('queue',queue);
 const card=el('div',null,'q');card.append(el('div','உங்கள் மதிப்பெண்','m'),el('strong',score+' / '+Q.length));app.append(card);
 if(wrong.length){const b=el('button','தவறானவற்றை மீண்டும் எழுது','opt c1');const w=wrong.slice();b.onclick=()=>start(w,'மீள்பயிற்சி');app.append(b)}
 const h=el('button','முகப்பு','opt c0');h.onclick=home;app.append(h);
 wrong.forEach(r=>{const d=el('div',null,'row');d.append(el('span',r[0]),el('span',r[1]));app.append(d)});
 sync()}

document.getElementById('top').onclick=home;
home();
