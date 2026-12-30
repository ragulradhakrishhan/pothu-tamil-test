const app=document.getElementById('app');
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* number the topics: u<unit>t<n> */
const topics={};
SYLLABUS.forEach(u=>{let n=0;u.list=u.groups.map(([g,names])=>[g,names.map(name=>topics['u'+u.n+'t'+ ++n]={id:'u'+u.n+'t'+n,n,name,unit:u,sets:[]})])});
/* data line: question|answer  or  question|answer|wrong|wrong|wrong ; "#6" starts class 6 */
window.TESTS.forEach(t=>{let c=0;const rows=[];t.raw.split('\n').forEach(l=>{l=l.trim();if(!l)return;if(l[0]=='#'){c=+l.slice(1);return}const [w,a,...wrong]=l.split('|');rows.push({w:w.replace(/^\*/,''),a,wrong,c})});topics[t.topic].sets.push({...t,rows})});
const count=list=>list.reduce((n,t)=>n+t.sets.reduce((s,x)=>s+x.rows.length,0),0);

let queue=read('queue',[]),marks=read('marks',[]),online=true,run=0,quiz=null;
const api=(path,opt={})=>fetch(DB.url+'/rest/v1/'+path,{...opt,headers:{...DB.headers,...opt.headers}}).then(r=>{if(!r.ok&&r.status!=409)throw r.status;return r});
let sending=false;
async function sync(){if(sending)return;sending=true;const before=JSON.stringify([marks,online]);
 try{while(queue.length){await api('attempts',{method:'POST',body:JSON.stringify({...queue[0],at:undefined}),headers:{Prefer:'return=minimal'}});queue.shift();write('queue',queue)}
  marks=await (await api('attempts?select=id,test,score,total,created_at&order=created_at.desc&limit=200')).json();write('marks',marks);online=true}
 catch(e){online=false}
 sending=false;if(!quiz&&before!=JSON.stringify([marks,online]))route()}
setInterval(()=>{if(!document.hidden&&!quiz)sync()},10000);
addEventListener('online',sync);
const all=()=>[...queue.map(q=>({...q,created_at:q.at})),...marks.filter(m=>!queue.some(q=>q.id==m.id))];

function link(href,no,title,sub,cls){const a=el('a',null,'item '+(cls||''));a.href=href;const t=el('span',title,'t');t.append(el('small',sub));a.append(el('span',no,'no'),t);return a}
function crumb(...parts){const d=el('div',null,'crumb');parts.forEach(([text,href],i)=>{if(i)d.append(' / ');const a=el('a',text);a.href=href;d.append(a)});app.append(d)}
function history(list){if(!list.length){app.append(el('div','இன்னும் தேர்வு எழுதவில்லை.','m'));return}
 list.slice(0,15).forEach(r=>{const d=el('div',null,'row'),l=el('span',r.test);
  l.append(el('div',new Date(r.created_at).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}),'m'));
  d.append(l,el('b',r.score+' / '+r.total));app.append(d)})}

const BOOKS={new:'புதிய பள்ளிப் புத்தகத்தில் உள்ளவை',old:'பழைய பள்ளிப் புத்தகத்தில் உள்ளவை'};
const bookSets=k=>Object.values(topics).flatMap(t=>t.sets.filter(s=>s.book==k));
function bookPage(k){crumb(['முகப்பு','#']);const b=el('div',null,'band u'+(k=='new'?1:4));b.append(el('h1',BOOKS[k]));app.append(b);grids(bookSets(k),1)}

function home(){const m=all(),sum=m.reduce((a,r)=>a+r.score,0),tot=m.reduce((a,r)=>a+r.total,0);
 const s=el('div',null,'stats');[['எழுதிய தேர்வுகள்',m.length],['சராசரி',tot?Math.round(sum/tot*100)+'%':'-'],['கேள்விகள்',count(Object.values(topics))]].forEach(([k,v])=>{const d=el('div');d.append(el('b',v),el('span',k,'m'));s.append(d)});app.append(s);
 const books=Object.keys(BOOKS).filter(k=>bookSets(k).length);
 if(books.length){app.append(el('h2','பள்ளிப் புத்தகங்கள்'));books.forEach((k,i)=>app.append(link('#'+k,i+1,BOOKS[k],bookSets(k).reduce((n,s)=>n+s.rows.length,0)+' கேள்விகள்',k=='new'?'u1 book':'u4 book')))}
 app.append(el('h2','பாடத்திட்டம்'));
 SYLLABUS.forEach(u=>{const n=count(u.list.flatMap(g=>g[1]));app.append(link('#u'+u.n,u.n,u.name,'தேர்வில் '+u.q+' கேள்விகள் · '+(n?n+' பயிற்சிக் கேள்விகள்':'கேள்விகள் இன்னும் சேர்க்கப்படவில்லை'),'u'+u.n+(n?'':' empty')))});
 app.append(el('h2','சமீபத்திய மதிப்பெண்கள்'));
 if(!online)app.append(el('div','இணைப்பு இல்லை. புதிய மதிப்பெண்கள் இந்தக் கருவியில் காத்திருக்கின்றன.','m'));
 history(m)}

function unit(u){crumb(['முகப்பு','#']);const b=el('div',null,'band u'+u.n);b.append(el('div','அலகு '+u.n,'m'),el('h1',u.name),el('div','தேர்வில் '+u.q+' கேள்விகள்','m'));app.append(b);
 u.list.forEach(([g,list])=>{app.append(el('h2',g||'தலைப்புகள்'));list.forEach(t=>{const n=count([t]);app.append(link('#'+t.id,t.n,t.name,n?n+' கேள்விகள்':'இன்னும் சேர்க்கப்படவில்லை','u'+u.n+(n?'':' empty')))})})}

function topic(t){const u=t.unit;crumb(['முகப்பு','#'],['அலகு '+u.n,'#u'+u.n]);const b=el('div',null,'band u'+u.n);b.append(el('h1',t.name));app.append(b);
 if(!t.sets.length){app.append(el('h2','கேள்விகள் இன்னும் சேர்க்கப்படவில்லை'));return}
 grids(t.sets,u.n)}

function grids(sets,un){ const best={};all().forEach(r=>{best[r.test]=Math.max(best[r.test]||0,Math.round(r.score/r.total*100))});
 sets.forEach(set=>{const grid=(title,items)=>{app.append(el('h2',title));const g=el('div',null,'grid');items.forEach(([name,rows])=>{const key=set.name+' · '+name,x=el('button',name,'tile u'+un);x.append(el('small',rows.length+' கேள்விகள்'),el('small',key in best?'சிறந்த மதிப்பெண் '+best[key]+'%':'எழுதவில்லை'));x.onclick=()=>start(set,rows,key);g.append(x)});app.append(g)};
  const parts=[];for(let s=0;s<set.rows.length;s+=50)parts.push(set.rows.slice(s,s+50));
  if(parts.length>1&&parts.at(-1).length<25){const x=parts.pop();parts.push(parts.pop().concat(x))}
  grid(set.name,parts.map((p,i)=>['Test '+(i+1),p]));
  const classes=[...new Set(set.rows.map(r=>r.c))].filter(Boolean);
  if(classes.length)grid('வகுப்பு வாரியாக',classes.map(c=>[c+'-ஆம் வகுப்பு',set.rows.filter(r=>r.c==c)]))})}

function route(){run++;quiz=null;app.textContent='';const h=location.hash.slice(1),u=SYLLABUS.find(x=>'u'+x.n==h);
 if(BOOKS[h])bookPage(h);else if(topics[h])topic(topics[h]);else if(u)unit(u);else home()}
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
document.querySelector('header a').onclick=()=>{if(quiz)route()};

/* two meanings too close to be offered together */
function overlap(x,y,syn){const parts=s=>s.split(/[,\/]/).map(p=>p.trim()).filter(Boolean);
 if(parts(x).some(p=>parts(y).some(q=>p.includes(q)||q.includes(p))))return true;
 return (syn||[]).some(g=>g.some(w=>x.includes(w))&&g.some(w=>y.includes(w)))}
function start(set,rows,key){quiz={set,key,q:shuf(rows.slice()),i:0,score:0,wrong:[]};ask()}
function ask(){run++;app.textContent='';scrollTo(0,0);const me=run,z=quiz,r=z.q[z.i];
 const bar=el('div',null,'bar'),fill=el('i');fill.style.width=z.i/z.q.length*100+'%';bar.append(fill);
 const card=el('div',null,'q');card.append(el('strong',r.w,r.w.length>30?'long':''),el('div',z.set.ask||(r.wrong.length?'சரியான விடை எது?':'பொருள் என்ன?'),'m'));
 app.append(bar,el('div',`${z.key} · கேள்வி ${z.i+1} / ${z.q.length} · சரி ${z.score}`,'m'),card);
 let others=r.wrong;
 if(!others.length){const valid=new Set(z.set.rows.filter(x=>x.w==r.w).map(x=>x.a));const clash=a=>[...valid].some(v=>overlap(v,a,z.set.syn));
  const picked=[];for(const a of shuf([...new Set(z.set.rows.map(x=>x.a))])){if(!valid.has(a)&&!clash(a)&&!picked.some(p=>overlap(p,a,z.set.syn)))picked.push(a);if(picked.length==3)break}
  others=picked}
 const fb=el('div',null,'fb');fb.setAttribute('role','status');
 const colors=['#17356b','#7a1f2b','#0d6470','#8a3b12'];
 const bs=shuf([r.a,...others]).map((a,n)=>{const b=el('button',null,'opt'),mark=el('i','அஆஇஈ'[n]);b.style.setProperty('--c',colors[n]);b.append(mark,el('span',a));
  b.onclick=()=>{const good=a==r.a;bs.forEach(([x,v])=>{x.disabled=true;if(v==r.a)x.classList.add('ok')});
   if(good)z.score++;else{b.classList.add('bad');z.wrong.push(r)}
   fb.textContent=(good?'சரி! ':'தவறு. ')+'சரியான விடை: '+r.a;
   setTimeout(()=>{if(me!=run)return;++z.i<z.q.length?ask():end()},good?1100:2500)};
  app.append(b);return [b,a]});
 app.append(fb)}

function end(){run++;app.textContent='';scrollTo(0,0);const z=quiz;
 queue.push({id:crypto.randomUUID(),player:'me',test:z.key,score:z.score,total:z.q.length,at:new Date().toISOString()});write('queue',queue);
 const card=el('div',null,'q');card.append(el('div',z.key,'m'),el('strong',z.score+' / '+z.q.length),el('div',Math.round(z.score/z.q.length*100)+'%','m'));app.append(card);
 if(z.wrong.length){const b=el('button','தவறானவற்றை மீண்டும் எழுது','go');b.onclick=()=>start(z.set,z.wrong,z.set.name+' · மீள்பயிற்சி');app.append(b)}
 const back=el('button','தொடரவும்','go');back.onclick=route;app.append(back);
 if(z.wrong.length)app.append(el('h2','தவறிய விடைகள்'));
 z.wrong.forEach(r=>{const d=el('div',null,'row');d.append(el('span',r.w),el('span',r.a));app.append(d)});
 sync()}

route();sync();
