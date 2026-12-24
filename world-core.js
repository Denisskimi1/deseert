
const $=id=>document.getElementById(id),cv=$('c'),x=cv.getContext('2d'),T=40,N=90,keys={};
let p,map,mobs,day,time,sel,over,stick=null,hit=false,mouse=null,cd=0,deco=[],pits=[];
const R=[['axe','Топор (1): больше дерева',{w:15,s:10}],['spear','Копьё (2): урон 25',{w:25,s:10}],['wall','Стена (3)',{w:10}],['door','Дверь (4)',{w:15}],['fire','Костёр (5): лечит',{w:10,s:8}],['pick','Кирка: больше камня',{w:20,s:10}],['sword','Меч: урон 40',{w:20,s:40}],['bow','Лук: бьёт издалека',{w:35}],['arrow','Стрелы, 5 штук',{w:8,s:5}],['armor','Броня: урон вдвое меньше',{w:30,s:30,m:4}],['swall','Каменная стена',{s:15}],['heal','Бинт (H): +40 здоровья',{w:8}],['helmet','Шлем: ещё меньше урона',{s:20,w:10,m:2}],['boots','Сапоги: быстрее бег',{w:15,m:3}],['torch','Факел: свет ночью',{w:12}],['spikes','Шипы: ранят врагов',{w:20,s:5}],['bag','Спальник: вторая жизнь',{w:30,m:3}],['stew','Рагу: +80 сытости',{w:5,m:2}],['eat','Съесть мясо (F)',{m:1}],['research','Стол изучения',{w:30,s:15}]];
let menuOn=false,shot=null,helpOn=false,studyOn=false;const menu=document.createElement('div');document.body.append(menu);menu.className='panel';
menu.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,480px);max-height:70vh;overflow:auto;background:#2b2a24f2;padding:12px;border-radius:8px;display:none;grid-template-columns:1fr 1fr;gap:6px';
function toggle(){menuOn=!menuOn;invOn=false;ui()}
let invOn=false;const inv=document.createElement('div');document.body.append(inv);inv.className='panel';inv.style.cssText=menu.style.cssText+';grid-template-columns:repeat(4,1fr)';
function bag(){invOn=!invOn;menuOn=false;ui()}
const items=[['w','🪵','Дерево'],['s','🪨','Камень'],['m','🥩','Мясо'],['milk','🥛','Молоко'],['axe','🪓','Топор'],['pick','⛏️','Кирка'],['spear','🔱','Копьё'],['sword','🗡️','Меч'],['bow','🏹','Лук'],['arrow','➶','Стрелы'],['armor','🛡️','Броня'],['wall','🟫','Стена'],['swall','⬜','Кам. стена'],['door','🚪','Дверь'],['fire','🔥','Костёр'],['helmet','⛑️','Шлем'],['boots','🥾','Сапоги'],['torch','🔦','Факел'],['spikes','🔺','Шипы'],['bag','🛏️','Спальник'],['research','🔬','Стол изучения'],['scrap','⚙️','Хлам']];
function use(k){if(over)return;
 if(k==='hand'||['axe','pick','sword','spear','bow'].includes(k)){
  if(k!=='hand'&&!p[k])return;
  p.hand=k;sel=null;invOn=false;ui();return;
 }
 if(k==='m')return craft('eat');
 if(k==='milk'&&p.milk>0){p.milk--;p.food=Math.min(100,p.food+25);p.hp=Math.min(100,p.hp+5);say('Молоко выпито.')}
 else if(['wall','swall','door','fire','spikes','bag','research'].includes(k)){sel=k;invOn=false;say('Нажми удар, чтобы поставить предмет.')}
 else say('Этот предмет нельзя взять в руку.');
 ui();
}

const nm={w:'дерево',s:'камень',m:'мясо',scrap:'хлам'};
const basics=['axe','pick','wall','fire','heal','eat','research'];
const studyCosts={spear:8,door:6,sword:16,bow:12,arrow:5,armor:24,swall:12,helmet:14,boots:10,torch:6,spikes:10,bag:20,stew:8};
const say=t=>$('msg').textContent=t;
let trails=[];

// Curved dirt tracks connect the barrels that exist when a world is created.
function makeTrails(worldMap){
 const barrels=Object.entries(worldMap).filter(([,v])=>v.t==='barrel').map(([k])=>{
  const [x,z]=k.split(',').map(Number);return [x+.5,z+.5];
 });
 const used=new Set(),paths=[];
 function hash(a,b){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296}
 function connect(a,b,seed){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
  const bend=(hash(seed,71)-.5)*Math.min(4,len*.38);
  const cx=(a[0]+b[0])/2-dz/len*bend,cz=(a[1]+b[1])/2+dx/len*bend;
  const pts=[];
  for(let k=0;k<=8;k++){const t=k/8,s=1-t;pts.push([s*s*a[0]+2*s*t*cx+t*t*b[0],s*s*a[1]+2*s*t*cz+t*t*b[1]])}
  paths.push(pts);
 }
 for(let i=0;i<barrels.length;i++){
  const a=barrels[i];let best=-1,dist=23;
  for(let j=0;j<barrels.length;j++)if(i!==j){
   const d=Math.hypot(a[0]-barrels[j][0],a[1]-barrels[j][1]);
   if(d<dist){dist=d;best=j}
  }
  if(best>=0){
   const key=Math.min(i,best)+':'+Math.max(i,best);
   if(!used.has(key)){used.add(key);connect(a,barrels[best],i)}
  }else{
   const ang=hash(i,29)*Math.PI*2;
   connect(a,[Math.max(.5,Math.min(N-.5,a[0]+Math.cos(ang)*5)),Math.max(.5,Math.min(N-.5,a[1]+Math.sin(ang)*5))],i);
  }
 }
 return paths;
}
function clearTrailCorridor(worldMap,paths){
 for(const path of paths)for(let s=1;s<path.length;s++){
  const [ax,az]=path[s-1],[bx,bz]=path[s],dx=bx-ax,dz=bz-az,den=dx*dx+dz*dz||1;
  for(let x=Math.floor(Math.min(ax,bx))-1;x<=Math.floor(Math.max(ax,bx))+1;x++)
   for(let z=Math.floor(Math.min(az,bz))-1;z<=Math.floor(Math.max(az,bz))+1;z++){
    const key=x+','+z,o=worldMap[key];if(!o||!['tree','rock'].includes(o.t))continue;
    const t=Math.max(0,Math.min(1,((x+.5-ax)*dx+(z+.5-az)*dz)/den));
    if(Math.hypot(x+.5-ax-t*dx,z+.5-az-t*dz)<.82)delete worldMap[key];
   }
 }
}


function reset(clearSave=true){
 p={hand:'hand',x:N*T/2,y:N*T/2,hp:100,food:100,w:0,s:0,m:0,milk:0,scrap:0,learned:{},researchVersion:1,axe:0,spear:0,wall:0,door:0,fire:0,a:0};
 map={};mobs=[];day=1;time=0;sel=null;over=false;menuOn=false;invOn=false;studyOn=false;helpOn=false;hit=false;cd=0;shot=null;mouse=null;if(clearSave)try{siteStore.removeItem('pustosh')}catch(e){}
 const put=(a,b,t)=>{if(a>=0&&b>=0&&a<N&&b<N&&Math.hypot(a-N/2,b-N/2)>2)map[a+','+b]={t,hp:5}},rnd=()=>Math.random()*N|0;
 for(let i=0;i<740;i++)put(rnd(),rnd(),'tree');
 pits=[[N/2+7,N/2-5]];for(let i=0;i<22;i++)pits.push([4+Math.random()*(N-8)|0,4+Math.random()*(N-8)|0]);
 for(const[a,b]of pits)for(let i=0;i<16;i++)put(a+(Math.random()*7|0)-3,b+(Math.random()*7|0)-3,'rock');
 for(let i=0;i<110;i++){const a=rnd(),b=rnd(),k=a+','+b;if(!map[k]&&Math.hypot(a-N/2,b-N/2)>3)map[k]={t:'barrel',hp:4}}
 for(const [a,b] of [[N/2+4,N/2],[N/2-4,N/2]]){const k=a+','+b;if(!map[k])map[k]={t:'barrel',hp:4}}
 deco=[];for(let i=0;i<13600;i++)deco.push({x:Math.random()*N*T,y:Math.random()*N*T,k:i<11333?'grass':i<12466?'leaf':i<13114?'bush':'flower',r:Math.random()});
 trails=makeTrails(map);clearTrailCorridor(map,trails);for(let i=0;i<14;i++)spawn(['pig','sheep','cow','bull'][i%4]);
 ui();
}
let nextMobId=0;
function spawn(t){const a=Math.random()*7,d=450+Math.random()*300;
 mobs.push({id:++nextMobId,t,x:clamp(p.x+Math.cos(a)*d),y:clamp(p.y+Math.sin(a)*d),hp:t=='wolf'?40+Math.min(day,30)*5:A[t][0],cd:0,mk:0,a})}
const A={pig:[30,2],sheep:[30,2],cow:[60,4],bull:[80,5],zombie:[85,0]},kinds=Object.keys(A);
function milk(){if(over)return;const m=mobs.find(m=>(m.t=='cow'||m.t=='sheep')&&Math.hypot(m.x-p.x,m.y-p.y)<60);
 if(!m)return say('Подойдите вплотную к корове или овце.');
 if(m.mk>0)return say('Молока пока нет, подождите.');
 m.mk=30;p.milk=(p.milk||0)+1;say('Молоко в инвентаре (I). Нажмите на него, чтобы выпить.');ui()}
const clamp=v=>Math.max(15,Math.min(N*T-15,v));
const at=(a,b)=>map[(a/T|0)+','+(b/T|0)];
function move(e,dx,dy,me){
 const free=(a,b)=>{for(const[i,j]of[[-11,-11],[11,-11],[-11,11],[11,11]]){const o=at(a+i,b+j);if(o&&!['fire','spikes','bag'].includes(o.t)&&!(me&&o.t=='door'))return o}return null};
 let block=null,o;
 o=free(clamp(e.x+dx),e.y);o?block=o:e.x=clamp(e.x+dx);
 o=free(e.x,clamp(e.y+dy));o?block=o:e.y=clamp(e.y+dy);
 return block;
}
function craft(k){
 if(over)return reset();
 if(!basics.includes(k)&&studyCosts[k]&&!p.learned?.[k])return say('Сначала изучите рецепт за хлам у стола.');
 const r=R.find(q=>q[0]==k),build=['wall','door','fire','swall','spikes','bag','research'].includes(k);
 if(build&&p[k]>0){menuOn=false;sel=sel==k?null:k;say(sel?'Нажмите «Удар» или кликните, чтобы поставить перед собой.':'');return ui()}
 if(['axe','spear','pick','sword','bow','armor','helmet','boots','torch'].includes(k)&&p[k])return say('Уже есть.');
 for(const i in r[2])if(p[i]<r[2][i])return say('Нужно: '+Object.entries(r[2]).map(([a,n])=>nm[a]+' '+n).join(', '));
 for(const i in r[2])p[i]-=r[2][i];
 if(k=='eat'){p.food=Math.min(100,p.food+40);p.hp=Math.min(100,p.hp+15)}else if(k=='stew'){p.food=Math.min(100,p.food+80);p.hp=Math.min(100,p.hp+25)}else if(k=='heal')p.hp=Math.min(100,p.hp+40);else{p[k]=(p[k]||0)+(k=='arrow'?5:1);if(build){sel=k;menuOn=false}}
 say('Готово.');ui();
}
function ui(){$('bar').innerHTML='';
 const add=(t,f,on)=>{const b=document.createElement('button');b.textContent=t;if(on)b.className='on';b.onclick=()=>{f();b.blur()};$('bar').append(b)};
 add('Удар (пробел)',()=>over?reset():hit=true);
 add('Доить (E)',milk);
 add('Изучение',openStudy);
 add('Помощь',showHelp,helpOn);
 add('Новая игра',()=>{if(Date.now()-asked<4000){asked=0;reset()}else{asked=Date.now();say('Нажмите «Новая игра» ещё раз, чтобы стереть прогресс.')}});
 add('Инвентарь (I)',bag,invOn);
 inv.innerHTML='';inv.style.display=invOn?'grid':'none';
 for(const[k,ic,n]of items)if(p[k]>0){add(ic+' '+n+' ×'+p[k],()=>use(k),sel==k);inv.append($('bar').lastChild)}
 if(invOn){add(inv.children.length?'Закрыть':'Пусто. Закрыть',bag);inv.append($('bar').lastChild)}
 add('Крафт (Q)',toggle,menuOn);
 menu.innerHTML='';menu.style.display=menuOn?'grid':'none';
 for(const[k,n,c]of R){add(n+(p[k]?' ×'+p[k]:'')+' | '+Object.entries(c).map(([a,v])=>nm[a]+' '+v).join(', '),()=>craft(k),sel==k);$('bar').lastChild.disabled=!!(studyCosts[k]&&!p.learned?.[k]);if($('bar').lastChild.disabled)$('bar').lastChild.textContent='🔒 '+n+' · изучить за '+studyCosts[k]+' хлама';menu.append($('bar').lastChild)}
}
function act(){
 cd=.35;const fx=p.x+Math.cos(p.a)*34,fy=p.y+Math.sin(p.a)*34,key=(fx/T|0)+','+(fy/T|0),o=map[key];
 if(sel){const a=(fx/T|0)*T+20,b=(fy/T|0)*T+20;
  if(!o&&fx>0&&fy>0&&Math.max(Math.abs(a-p.x),Math.abs(b-p.y))>31){map[key]={t:sel,hp:sel==='fire'?5:sel==='swall'?35:12};if(!--p[sel])sel=null;ui()}
  else say('Здесь не поставить, отойдите чуть назад.');return;
 }
 const tool=p.hand||'hand';
 let m=mobs.find(m=>Math.hypot(m.x-fx,m.y-fy)<32),far=false;
 if(!m&&!o&&tool==='bow'&&p.arrow>0){
  m=mobs.find(m=>Math.hypot(m.x-p.x,m.y-p.y)<260&&Math.cos(Math.atan2(m.y-p.y,m.x-p.x)-p.a)>.96);
  if(m){far=true;p.arrow--;shot=[m.x,m.y,time];ui()}
 }
 if(m){
  if(tool==='axe'||tool==='pick'||(tool==='sword'&&m.t==='zombie')){say('Этот инструмент здесь не подходит.');return}
  m.hp-=far?30:tool==='sword'?40:tool==='spear'?25:10;
  if(m.t==='bull')m.angry=true;
  if(m.hp<=0){mobs.splice(mobs.indexOf(m),1);
   if(m.t==='zombie'){const n=2+(Math.random()*4|0);p.scrap=(p.scrap||0)+n;say('Хлам: +'+n)}
   else{p.m+=m.t==='wolf'?1:A[m.t][1];say('Добыто мясо.')}ui()
  }return;
 }
 if(!o)return;
 if(tool!=='hand'&&!(tool==='axe'&&o.t==='tree')&&!(tool==='pick'&&o.t==='rock')){
  say('Этот инструмент здесь не подходит.');return;
 }
 if(o.t==='barrel'){if(--o.hp<=0){const n=4+Math.random()*6|0;p.scrap=(p.scrap||0)+n;delete map[key];say('Хлам: +'+n);ui()}return}
 const g=tool==='hand'?2:5;
 if(o.t==='tree')p.w+=g;
 if(o.t==='rock')p.s+=g;
 if(--o.hp<=0)delete map[key];
 if(o.t==='tree'||o.t==='rock')ui();
}

function step(dt){
 if(menuOn||invOn||helpOn||studyOn)return;
 let dx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),dy=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
 if(stick){dx=(stick.cx-stick.x)/40;dy=(stick.cy-stick.y)/40}
 const l=Math.hypot(dx,dy);
 if(l>.2){const k=(p.boots?195:150)*dt/Math.max(1,l);move(p,dx*k,dy*k,true);p.a=Math.atan2(dy,dx)}
 if(mouse)p.a=Math.atan2(mouse.y-cv.height/2,mouse.x-cv.width/2);
 cd-=dt;if((hit||keys.Space)&&cd<=0){act();hit=false}
 const was=time>=150;time+=dt;const night=time>=150;
 if(night&&!was){say('Наступила ночь.');for(let i=0;i<2+Math.min(day,12);i++)spawn('wolf');for(let i=0;i<2+Math.min(6,day/3|0);i++)spawn('zombie')}
 if(time>=300){time=0;mobs=mobs.filter(m=>m.t!='wolf'&&m.t!='zombie');
  if(++day>200){over=true;say('Победа! Вы пережили 200 дней. «Удар» начнёт заново.')}else{say('Рассвет. День '+day);for(let i=0;i<18;i++){let a=Math.random()*N|0,b=Math.random()*N|0;if(i>=13&&trails.length){const path=trails[Math.random()*trails.length|0],pt=path[Math.random()*path.length|0];a=Math.floor(pt[0]);b=Math.floor(pt[1])}const k=a+','+b;if(!map[k]&&Math.hypot(a*T-p.x,b*T-p.y)>300)map[k]={t:i<7?'tree':i<13?'rock':'barrel',hp:i<13?5:4}}for(let i=0;i<2&&mobs.length<24;i++)spawn(kinds[Math.random()*4|0])}}
 p.food=Math.max(0,p.food-dt*.3);if(!p.food)p.hp-=dt*3;
 for(const k in map)if(map[k].t=='fire'){const[a,b]=k.split(',');if(Math.hypot(p.x-a*T-20,p.y-b*T-20)<80&&p.food>0){p.hp=Math.min(100,p.hp+dt*4);break}}
 for(const m of mobs){m.cd-=dt;m.mk-=dt;const w=m.t=='wolf'||m.t==='zombie'||m.angry;const target=(globalThis.mpTargets?.()||[p]).reduce((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)<=Math.hypot(b.x-m.x,b.y-m.y)?a:b);const d=Math.hypot(target.x-m.x,target.y-m.y);
  if(w)m.a=Math.atan2(target.y-m.y,target.x-m.x);else if(Math.random()<dt*.5)m.a=Math.random()*7;
  const v=(m.t==='zombie'?58:m.angry?105:w?90:35)*dt,o=move(m,Math.cos(m.a)*v,Math.sin(m.a)*v);
  if(w&&m.cd<=0){if(d<28){target.hp-=(target.armor?5:10)-(target.helmet?2:0);m.cd=1}else if(o&&(o.t=='wall'||o.t=='door'||o.t=='swall')){o.hp--;m.cd=1;if(o.hp<=0)for(const k in map)if(map[k]==o)delete map[k]}}}
 for(const m of mobs){const t=at(m.x,m.y);if(t&&t.t=='spikes')m.hp-=15*dt}
 mobs=mobs.filter(m=>m.hp>0);
 const b=p.hp<=0&&Object.keys(map).find(k=>map[k].t=='bag');
 if(b){const[i,j]=b.split(',');delete map[b];p.x=i*T+20;p.y=j*T+20;p.hp=p.food=60;mobs=mobs.filter(m=>Math.hypot(m.x-p.x,m.y-p.y)>400);say('Вы очнулись в спальнике.')}
 if(p.hp<=0){p.hp=0;over=true;say('Вы погибли на день '+day+'. «Удар» начнёт заново.')}
}
function shade(a,b,rx,ry){x.fillStyle='#0005';x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()}
function oval(a,b,rx,ry,c){x.fillStyle=c;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()}
function ball(a,b,r,l,d,ry=r){const g=x.createRadialGradient(a-r*.4,b-ry*.5,1,a,b,Math.max(r,ry)*1.15);g.addColorStop(0,l);g.addColorStop(1,d);oval(a,b,r,ry,g)}
function line(a,b,c,d,w,col){x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
function poly(c,q){x.fillStyle=c;x.beginPath();for(let k=0;k<q.length;k+=2)x.lineTo(q[k],q[k+1]);x.fill()}
function tile(a,b,t,i,now){
 if(t==='barrel'){shade(a+8,b+12,20,8);ball(a,b-4,15,'#b88a51','#563622',22);for(const v of [-17,5]){line(a-13,b+v,a+13,b+v,4,'#53616a');line(a-12,b+v-1,a+10,b+v-1,1,'#aab2ae')}oval(a,b-23,13,5,'#785035');oval(a+5,b-24,3,2,'#353b3c');return}
 if(t==='research'){shade(a+10,b+13,28,10);for(const u of [-17,17])line(a+u,b+12,a+u,b-12,6,'#65452d');x.fillStyle='#795033';x.fillRect(a-25,b-16,50,10);x.fillStyle='#b78a56';x.fillRect(a-25,b-21,50,8);poly('#40606b',[a-16,b-22,a+6,b-27,a+17,b-19,a-6,b-14]);line(a-9,b-24,a+8,b-25,2,'#d6dbb8');ball(a+16,b-25,5,'#e4eacb','#71978c');return}
 if(t=='tree'&&i%4!==0){pine(a,b,i,now);return}
 if(t=='tree'){shade(a+16,b+12,28,11);line(a,b+10,a,b-24,11,'#4e3420');line(a-2,b+8,a-2,b-22,4,'#8a6440');
  const s=Math.sin(now+i)*1.5;for(const[u,v,r]of[[-15,-26,17],[15,-28,17],[0,-33,22],[-8,-48,16],[10,-46,15],[0,-60,12]])ball(a+u+s*(-v/40),b+v,r,i%3?'#86b551':'#6fae7a','#1d3b23')}
 else if(t=='rock'){shade(a+9,b+12,23,9);poly('#56554f',[a-20,b+10,a-18,b-6,a-6,b-4,a-3,b+16]);poly('#77756d',[a-3,b+16,a-6,b-4,a+17,b-9,a+21,b+9,a+10,b+16]);poly('#b9b6aa',[a-18,b-6,a-8,b-21,a+9,b-23,a+17,b-9,a-6,b-4]);line(a-8,b-20,a+8,b-22,2,'#e4e1d5');oval(a-13,b+12,7,3,'#617a3d')}
 else if(t=='fire'){const f=Math.sin(now*9+i)*2;ball(a,b,34,'#ffb34066','#ffa62b00');for(let k=0;k<8;k++)ball(a+Math.cos(k*.785)*14,b+Math.sin(k*.785)*9,5,'#bbb8ad','#4d4b45');for(const[u,h,c]of[[0,26,'#e2571e'],[-4,17,'#ff8c1a'],[3,13,'#ffd23e']])poly(c,[a+u-8,b+3,a+u+f,b-h-f,a+u+8,b+3])}
 else if(t=='spikes'){shade(a+4,b+8,20,8);for(const[u,v]of[[-11,-5],[9,-7],[-2,4],[-13,11],[12,9]]){poly('#6b4a2f',[a+u-5,b+v+4,a+u,b+v-18,a+u,b+v+6]);poly('#c99a62',[a+u,b+v-18,a+u+5,b+v+4,a+u,b+v+6])}}
 else if(t=='bag'){shade(a+4,b+6,19,12);ball(a,b,18,'#6f9ac4','#243a57',11);ball(a-10,b-2,7,'#fff','#aaa',6)}
 else{const c={wall:['#b98a55','#7a5231'],swall:['#a9a79f','#66645e'],door:['#d6a566','#8a5a2c']}[t];shade(a+14,b+18,26,10);
  x.fillStyle=c[1];x.fillRect(a-20,b-6,40,26);x.fillStyle=c[0];x.fillRect(a-20,b-30,40,24);x.strokeStyle='#0007';x.lineWidth=2;x.strokeRect(a-20,b-30,40,50);
  for(const q of[-18,2,11])line(a-19,b+q,a+19,b+q,1,'#0006');if(t=='door'){x.fillStyle='#4a2f18';x.fillRect(a-9,b-2,18,22);ball(a+5,b+9,2.5,'#ffe9a0','#b58a20')}}
}
function beast(m){if(m.t==='cow'||m.t==='bull'){bovine(m);return}const d=Math.cos(m.a)<0?-1:1,big=m.t=='cow'||m.t=='bull',R=big?22:16,r=big?14:11,
 [l,k]={pig:['#ffc4c8','#b9606c'],sheep:['#fffdf3','#aaa393'],cow:['#ffffff','#a9a49a'],bull:['#8a5a40','#24120b'],wolf:['#9a9aa8','#26262e'],zombie:['#91a072','#46543b']}[m.t];
 const w=Math.sin(performance.now()/110+m.x/9)*3;
 x.save();x.translate(m.x,m.y);shade(5,12,R+5,7);x.scale(d,1);
 [-R+6,-R+13,R-13,R-6].forEach((u,n)=>line(u,0,u+(n%2?w:-w),12,5,n%2?k:'#2b2420'));
 line(-R,-8,-R-9,m.t=='wolf'?-14:2,m.t=='wolf'?7:3,k);ball(0,-6,R,l,k,r);
 if(m.t=='sheep')for(let n=0;n<9;n++)ball(Math.cos(n*.7)*13,-7+Math.sin(n*.7)*8,7,l,k);
 if(m.t=='cow'){oval(-7,-10,7,6,'#222');oval(7,-1,6,5,'#222')}
 const hx=R+3,hy=-15;ball(hx,hy,big?10:9,m.t=='sheep'?'#77675c':l,m.t=='sheep'?'#2c2420':k);
 poly(k,[hx-7,hy-6,hx-6,hy-16,hx,hy-8]);
 if(big){line(hx-3,hy-9,hx+2,hy-18,3,'#f2e6bd');line(hx+4,hy-8,hx+11,hy-15,3,'#f2e6bd')}
 if(m.t!='sheep')ball(hx+8,hy+3,6,m.t=='wolf'?l:'#ffb9bd',m.t=='wolf'?k:'#b86470',5);
 oval(hx+3,hy-2,2,2,m.t=='wolf'||m.angry?'#ff3020':'#111');x.restore()}
function hero(){const moving=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight||stick,
 w=moving?Math.sin(performance.now()/90)*5:0,d=Math.cos(p.a)<0?-1:1;
 x.save();x.translate(p.x,p.y);shade(6,14,18,7);x.strokeStyle='#ffe27a';x.lineWidth=2;x.beginPath();x.ellipse(0,12,19,9,0,0,7);x.stroke();
 line(-5,-2,-6+w,13,7,'#2d3b59');line(5,-2,6-w,13,7,'#3d5078');
 if(p.boots){oval(-5+w,13,6,4,'#4a2a14');oval(7-w,13,6,4,'#4a2a14')}
 ball(-d*9,-12,8,'#8d7a4a','#3d331c',11);
 ball(0,-11,11,p.armor?'#c9ced3':'#e8643c',p.armor?'#555c66':'#8c2a18',14);x.fillStyle='#3a2a1a';x.fillRect(-10,-4,20,3);
 ball(0,-30,11,'#ffd7a8','#b9774a');
 if(p.helmet){x.fillStyle='#7d858e';x.beginPath();x.arc(0,-32,12,Math.PI,0);x.fill();line(-13,-32,13,-32,3,'#c3c9d0')}else{oval(0,-37,11,6,'#5a3b25')}
 oval(d*3,-29,1.7,2,'#222');oval(d*8,-29,1.7,2,'#222');line(d*2,-32,d*5,-32,1.5,'#593921');oval(d*8,-26,2,1.5,'#bf825b');line(d*4,-23,d*8,-24,1,'#754329');
 x.translate(d*7,-14);x.rotate(p.a);const h=cd>.2?27:18;line(0,0,h,0,7,'#f0bd8c');
 if(p.sword){line(h,0,h+26,0,6,'#e8edf2');line(h+4,-7,h+4,7,4,'#8a6238')}
 else if(p.spear){line(h-16,0,h+26,0,4,'#8a6238');poly('#eee',[h+24,-6,h+36,0,h+24,6])}
 else if(p.axe){line(h,0,h+17,0,5,'#8a6238');poly('#c4c2ba',[h+10,0,h+9,-12,h+21,-10,h+17,0])}
 else ball(h+6,0,8,'#d8d5ca','#55544e');
 ball(h,0,4.5,'#ffd7a8','#b9774a');x.restore();
 if(p.torch){const tx=p.x-d*15,ty=p.y-14;line(tx,ty+8,tx-d*3,ty-12,4,'#6b4a2f');ball(tx-d*3,ty-17,6+Math.sin(performance.now()/80),'#fff1a8','#e2571e')}
}
function draw(){
 const W=cv.clientWidth,H=cv.clientHeight,Z=1.3,now=performance.now()/600,hw=W/2/Z+60,hh=H/2/Z+80;
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 x.fillStyle='#1d241c';x.fillRect(0,0,W,H);x.save();x.translate(W/2,H/2);x.scale(Z,Z);x.translate(-p.x,-p.y);
 x.fillStyle='#5f7a3e';x.fillRect(0,0,N*T,N*T);
 if(!groundPattern)groundPattern=makeGround();if(groundPattern){x.fillStyle=groundPattern;x.fillRect(0,0,N*T,N*T)}
 const near=(a,b)=>Math.abs(a-p.x)<hw&&Math.abs(b-p.y)<hh;
 for(const[i,j]of pits){ball(i*T+20,j*T+20,150,'#8a8266aa','#7d765c00');ball(i*T+60,j*T,100,'#958d7299','#7d765c00')}
 for(const d of deco){if(!near(d.x,d.y))continue;const{x:u,y:v,r}=d;
  if(d.k=='grass'){const s=Math.sin(now+u/60+r*3)*3;oval(u,v,9,3,'#0002');[-6,-3,0,3,6].forEach((q,n)=>{x.strokeStyle=['#476a2e','#6f9440','#a9c465'][(n+(r*3|0))%3];x.lineWidth=2;x.beginPath();x.moveTo(u+q/2,v);x.quadraticCurveTo(u+q,v-9,u+q*1.8+s,v-12-r*9+Math.abs(q));x.stroke()})}
  else if(d.k=='leaf')oval(u,v,6,3,['#8d9a3c','#b58a35','#3f6b33'][r*3|0]);
  else if(d.k=='bush'){shade(u+7,v+7,18,7);for(const[a,b,c]of[[-9,0,10],[9,0,10],[0,-7,12],[0,3,10]])ball(u+a,v+b,c,'#7fb04c','#22451f');if(r>.6)for(const q of[-7,2,8])ball(u+q,v+q/3-5,3,'#ff8a70','#8c1f18')}
  else{line(u,v,u,v-9,2,'#476a2e');for(let k=0;k<5;k++)oval(u+Math.cos(k*1.26)*4,v-10+Math.sin(k*1.26)*3,3,3,r>.5?'#fff6dd':'#d6a3ee');oval(u,v-10,2.5,2,'#f2b01e')}}
 const list=[[p.y,hero]];
 for(const k in map){const[i,j]=k.split(','),a=i*T+20,b=j*T+20;if(near(a,b))list.push([map[k].t=='bag'||map[k].t=='spikes'?b-25:b,()=>tile(a,b,map[k].t,+i+ +j,now)])}
 for(const m of mobs)if(near(m.x,m.y))list.push([m.y,()=>beast(m)]);
 list.sort((a,b)=>a[0]-b[0]).forEach(o=>o[1]());
 if(shot&&time-shot[2]>=0&&time-shot[2]<.15)line(p.x,p.y-14,shot[0],shot[1]-8,2,'#f5e6b0');
 x.restore();
 const dark=Math.max(0,Math.min(1,(time-142)/8,(300-time)/8));
 if(dark){const R=(p.torch?260:110)*Z,g=x.createRadialGradient(W/2,H/2,R*.3,W/2,H/2,R);g.addColorStop(0,`rgba(5,8,30,${dark*.15})`);g.addColorStop(1,`rgba(5,8,30,${dark*.75})`);x.fillStyle=g;x.fillRect(0,0,W,H)}
 $('st').textContent=`❤ ${p.hp|0}  🍖 сытость ${p.food|0}  🪵 ${p.w}  🪨 ${p.s}  мясо ${p.m}  ⚙️ ${p.scrap||0}  |  День ${Math.min(day,200)}/200, ${time<150?'светло':'ночь'}`;
}
const helpPanel=document.createElement('section');helpPanel.id='helpPanel';helpPanel.hidden=true;helpPanel.innerHTML='<h2>Как играть</h2><p>WASD или стрелки — движение. Мышь — направление. Пробел или клик — удар.</p><p>Бейте деревья и камни для ресурсов. Q открывает крафт, I — инвентарь. Выберите постройку и ударьте в нужную сторону.</p><p>E — подоить корову или овцу. F — съесть мясо, H — использовать бинт. Ночью появляются волки. У костра восстанавливается здоровье.</p><p>На сенсорном экране используйте левый круг для движения, коснитесь мира для поворота и удерживайте кнопку удара.</p><p>Разбивайте бочки ради хлама. Постройте стол изучения, подойдите к нему и нажмите «Изучение». Изученные рецепты доступны в крафте. Крафт, инвентарь и изучение ставят мир на паузу. Прогресс сохраняется в этом браузере.</p><button id="closeHelp">Закрыть</button>';document.body.append(helpPanel);
function showHelp(){helpOn=!helpOn;helpPanel.hidden=!helpOn;for(const k in keys)keys[k]=false;hit=false;ui()}
$('closeHelp').onclick=showHelp;
let groundPattern=null;
function makeGround(){
 const c=document.createElement('canvas');c.width=c.height=192;
 const g=c.getContext('2d');if(!g)return null;
 let seed=12471;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<4300;i++){
  g.fillStyle=['#45652d55','#78934a66','#a2b85c55','#344d2844','#b9a96344'][i%5];
  const a=rand()*192,b=rand()*192;g.fillRect(a,b,1+rand()*3,1+rand()*2);
 }
 for(let i=0;i<90;i++){
  const a=rand()*192,b=rand()*192;g.strokeStyle='#b2a56a66';g.lineWidth=1;
  g.beginPath();g.moveTo(a,b);g.lineTo(a+3,b-2);g.stroke();
 }
 return x.createPattern(c,'repeat');
}
function pine(a,b,i,now){
 shade(a+15,b+10,27,10);
 line(a,b+9,a,b-28,9,'#513b28');line(a-2,b+6,a-2,b-25,3,'#99754a');
 const sway=Math.sin(now+i)*1.2;
 for(let k=0;k<4;k++){
  const y=b-11-k*14,r=25-k*4,tip=y-28,mid=a+sway*k/3;
  poly('#193b2c',[a-r,y+5,mid,tip,a+r,y+5,a+r*.48,y+2,a+r*.2,y+8,a-r*.3,y+3]);
  poly('#376c43',[a-r,y+1,mid,tip,a+r*.3,y-1,a-r*.2,y+4]);
  poly('#528354',[a-r*.8,y-2,mid,tip,a-r*.1,y-5]);
  for(let j=-2;j<=2;j++){
   const u=a+j*r/3;line(u,y-3-Math.abs(j)*2,u+3,y+1-Math.abs(j),1.3,'#78a06a');
  }
 }
}
function bovine(m){
 const d=Math.cos(m.a)<0?-1:1,w=Math.sin(performance.now()/115+m.x/12)*3;
 x.save();x.translate(m.x,m.y);x.scale(d,1);
 shade(5,13,29,9);
 for(const [u,v] of [[-17,0],[-9,0],[10,0],[19,0]]){
  line(u,v,u+(u%2?w:-w),13,6,'#55504a');
  line(u+(u%2?w:-w),12,u+(u%2?w:-w)+3,13,5,'#292722');
 }
 line(-22,-11,-30,-1+w,3,'#766d60');oval(-30,-w,3,5,'#39332d');
 ball(-2,-8,24,'#f7edda','#aaa28d',15);
 oval(-10,-13,9,8,'#34312c');oval(7,-3,8,6,'#49443a');oval(-18,-4,5,5,'#484337');
 ball(18,-13,12,'#e8ddc7','#817765',13);
 oval(17,-20,6,5,'#3a362e');
 for(const s of [-1,1]){
  line(19+s*6,-22,19+s*11,-29,3,'#e6d5ac');
  oval(19+s*12,-19,5,3,'#9e8973');
 }
 ball(27,-8,9,'#e6b6a2','#9a7361',6);
 oval(25,-9,1.4,1.3,'#55423b');oval(30,-9,1.4,1.3,'#55423b');
 oval(22,-17,2,2.3,'#211e19');oval(22.6,-17.7,.7,.7,'#fff5df');
 if(m.angry)line(19,-21,24,-19,2,'#593021');
 x.restore();
}
const researchPanel=document.createElement('section');
researchPanel.id='researchPanel';researchPanel.hidden=true;document.body.append(researchPanel);
function nearResearch(){
 return Object.entries(map).some(([k,o])=>{
  if(o.t!=='research')return false;
  const [a,b]=k.split(',').map(Number);
  return Math.hypot(p.x-a*T-20,p.y-b*T-20)<95;
 });
}
function closeStudy(){studyOn=false;researchPanel.hidden=true;ui()}
function openStudy(){
 if(over)return;
 if(!nearResearch())return say('Постройте стол изучения в крафте и подойдите к нему.');
 menuOn=invOn=false;studyOn=true;researchPanel.hidden=false;
 for(const k in keys)keys[k]=false;hit=false;ui();renderStudy();
}
function renderStudy(){
 researchPanel.innerHTML='';
 const title=document.createElement('h2');title.textContent='Стол изучения';researchPanel.append(title);
 const info=document.createElement('p');info.textContent='Хлам: '+(p.scrap||0)+' · Изучение открывает рецепт навсегда в этой игре.';researchPanel.append(info);
 const grid=document.createElement('div');grid.className='recipes';researchPanel.append(grid);
 for(const [k,cost] of Object.entries(studyCosts)){
  const recipe=R.find(r=>r[0]===k);if(!recipe)continue;
  const b=document.createElement('button');const learned=!!p.learned?.[k];
  b.textContent=recipe[1]+(learned?' · изучено':' · '+cost+' хлама');
  b.disabled=learned||(p.scrap||0)<cost;
  b.onclick=()=>{if(!studyOn||!nearResearch()||p.learned?.[k]||p.scrap<cost)return;
   p.scrap-=cost;p.learned??={};p.learned[k]=true;say('Рецепт изучен: '+recipe[1]);ui();renderStudy()};
  grid.append(b);
 }
 const close=document.createElement('button');close.textContent='Закрыть';close.onclick=closeStudy;researchPanel.append(close);
}

const codes={Digit1:'axe',Digit2:'spear',Digit3:'wall',Digit4:'door',Digit5:'fire',KeyF:'eat',KeyH:'heal'};
onkeydown=e=>{if(e.target instanceof HTMLButtonElement&&(e.code==='Space'||e.code==='Enter'))return;if(e.code==='Escape'&&helpOn){showHelp();return}if(e.code==='Escape'&&studyOn){closeStudy();return}if(helpOn||studyOn)return;keys[e.code]=true;if(codes[e.code]&&!e.repeat)craft(codes[e.code]);if((e.code=='KeyI'||e.code=='Tab')&&!e.repeat){e.preventDefault();bag()}if(e.code=='Escape'&&invOn)bag();if((e.code=='KeyQ'&&!e.repeat)||(e.code=='Escape'&&menuOn))toggle();if(e.code=='KeyE'&&!e.repeat)milk();if(e.code=='Space'){e.preventDefault();if(over)reset()}};
onkeyup=e=>keys[e.code]=false;
onblur=()=>{for(const k in keys)keys[k]=false;hit=false;stick=null;};
const pos=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
cv.onpointerdown=e=>{const q=pos(e);cv.setPointerCapture(e.pointerId);
 if(e.pointerType=='mouse'){mouse=q;over?reset():hit=true}else{mouse=null;stick={id:e.pointerId,x:q.x,y:q.y,cx:q.x,cy:q.y}}};
cv.onpointermove=e=>{const q=pos(e);if(e.pointerType=='mouse')mouse=q;else if(stick&&stick.id==e.pointerId){stick.cx=q.x;stick.cy=q.y}};
cv.onpointerup=cv.onpointercancel=e=>{if(stick&&stick.id==e.pointerId)stick=null};

const tc=document.createElement('div');tc.id='touchControls';tc.innerHTML='<div id="joy"><div id="knob"></div></div><button id="attackTouch">Удар</button>';document.body.append(tc);
const joy=$('joy'),knob=$('knob'),attack=$('attackTouch');let joyId=null,attackHeld=false,aimTouch=null;
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,l=Math.max(1,Math.hypot(dx,dy)/32),a=dx/l,b=dy/l;stick={x:0,y:0,cx:a,cy:b};knob.style.transform='translate('+a+'px,'+b+'px)'}
joy.onpointerdown=e=>{e.preventDefault();joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};
joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};
joy.onpointerup=joy.onpointercancel=e=>{if(e.pointerId===joyId){joyId=null;stick=null;knob.style.transform=''}};
attack.onpointerdown=e=>{e.preventDefault();attack.setPointerCapture(e.pointerId);attackHeld=true;keys.Space=true};
attack.onpointerup=attack.onpointercancel=()=>{attackHeld=false;keys.Space=false};
cv.onpointerdown=e=>{const q=pos(e);cv.setPointerCapture(e.pointerId);
 if(e.pointerType==='mouse'){mouse=q;over?reset():hit=true}
 else{mouse=q;aimTouch=e.pointerId;if(over)reset();else hit=true}};
cv.onpointermove=e=>{if(e.pointerType==='mouse'||e.pointerId===aimTouch)mouse=pos(e)};
cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===aimTouch)aimTouch=null};
cv.onpointerleave=e=>{if(e.pointerType==='mouse')mouse=null};
function refreshTouch(){tc.classList.toggle('active',!menuOn&&!invOn&&!helpOn&&!studyOn&&!over)}
const oldUi=ui;ui=function(){oldUi();refreshTouch()};
let last=performance.now();

function loop(t){const dt=Math.min(.05,(t-last)/1000);last=t;if(!over)step(dt);refreshTouch();draw();requestAnimationFrame(loop)}
let asked=0;
reset(false);
try{const s=JSON.parse(siteStore.getItem('pustosh'));if(s){({p,map,day,time,pits,mobs}=s);p.scrap??=0;p.learned??={};for(const k of Object.keys(studyCosts))if(p[k]>0)p.learned[k]=true;
 if(!p.researchVersion){for(let i=0,n=0;i<80&&n<10;i++){
  const a=Math.floor(p.x/T)+(Math.random()*17|0)-8,b=Math.floor(p.y/T)+(Math.random()*17|0)-8,k=a+','+b;
  if(a>=0&&b>=0&&a<N&&b<N&&!map[k]&&Math.hypot(a*T+20-p.x,b*T+20-p.y)>100){map[k]={t:'barrel',hp:4};n++}
 }p.researchVersion=1}ui()}}catch(e){}
setInterval(()=>{try{if(over)siteStore.removeItem('pustosh');else siteStore.setItem('pustosh',JSON.stringify({p,map,day,time,pits,mobs}))}catch(e){}},3000);
requestAnimationFrame(loop);
window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='pustosh-flush'){try{if(!over)siteStore.setItem('pustosh',JSON.stringify({p,map,day,time,pits,mobs}));else siteStore.removeItem('pustosh')}catch(err){}}});


ui=function(){};
const mpActors=new Map();
function spawnPoint(ref){
 for(let r=48;r<=240;r+=24)for(let a=0;a<Math.PI*2;a+=Math.PI/4){
  const xx=clamp(ref.x+Math.cos(a)*r),yy=clamp(ref.y+Math.sin(a)*r);
  if(!at(xx,yy)&&!at(xx+11,yy+11)&&!at(xx-11,yy-11))return [xx,yy];
 }
 return [N*T/2,N*T/2];
}
function revive(actor){
 const [xx,yy]=spawnPoint({x:N*T/2,y:N*T/2});
 actor.p.x=xx;actor.p.y=yy;actor.p.hp=100;actor.p.food=100;
}
globalThis.mpTargets=()=>Array.from(mpActors.values(),a=>a.p);
globalThis.roomWorld={
 add(id,name){
  if(mpActors.has(id))return;
  let player;
  if(!mpActors.size)player=p;
  else{
   const [xx,yy]=spawnPoint(mpActors.values().next().value.p);
   player={hand:'hand',x:xx,y:yy,hp:100,food:100,w:0,s:0,m:0,milk:0,scrap:0,learned:{},researchVersion:1,axe:0,spear:0,wall:0,door:0,fire:0,a:0};
  }
  mpActors.set(id,{id,name,p:player,sel:null,cd:0,input:{},seen:0});
 },
 remove(id){mpActors.delete(id)},
 input(id,input){const a=mpActors.get(id);if(a){a.input=input;a.seen=Date.now();if(Number.isFinite(input.angle))a.p.a=input.angle}},
 command(id,cmd){
  const a=mpActors.get(id);if(!a)return '';
  const saved=[p,sel,cd,hit,mouse,shot,over];
  p=a.p;sel=a.sel;cd=a.cd;hit=false;mouse=null;over=false;
  $('msg').textContent='';
  try{
   const k=cmd.key;
   if(cmd.type==='craft'&&R.some(r=>r[0]===k))craft(k);
   if(cmd.type==='use'&&(k==='hand'||items.some(r=>r[0]===k)))use(k);
   if(cmd.type==='milk')milk();
   if(cmd.type==='hit'&&cd<=0){act()}
   if(cmd.type==='study'&&nearResearch()&&Object.hasOwn(studyCosts,k)&&!p.learned?.[k]&&p.scrap>=studyCosts[k]){
    p.scrap-=studyCosts[k];p.learned??={};p.learned[k]=true;
    say('Рецепт изучен.');
   }
   a.sel=sel;a.cd=cd;
   return $('msg').textContent||'';
  }finally{[p,sel,cd,hit,mouse,shot,over]=saved}
 },
 tick(dt){
  if(!mpActors.size)return;
  const actors=Array.from(mpActors.values()),primary=actors[0],now=Date.now();
  for(const k in keys)delete keys[k];
  const input=primary.seen>now-700?primary.input:{};
  p=primary.p;sel=primary.sel;cd=primary.cd;hit=false;over=false;
  const vx=Number.isFinite(input.dx)?input.dx:(input.right?1:0)-(input.left?1:0),vy=Number.isFinite(input.dy)?input.dy:(input.down?1:0)-(input.up?1:0),vl=Math.max(1,Math.hypot(vx,vy));const speed=(p.boots?195:150)*dt;move(p,vx/vl*speed,vy/vl*speed,true);keys.Space=!!input.attack;
  const angle=Number.isFinite(input.angle)?input.angle:p.a;
  mouse={x:cv.width/2+Math.cos(angle)*100,y:cv.height/2+Math.sin(angle)*100};
  step(dt);primary.sel=sel;primary.cd=cd;
  if(over){revive(primary);over=false}
  for(const a of actors.slice(1)){
   const q=a.p,i=a.seen>now-700?a.input:{};
   const dx=Number.isFinite(i.dx)?i.dx:(i.right?1:0)-(i.left?1:0),dy=Number.isFinite(i.dy)?i.dy:(i.down?1:0)-(i.up?1:0),len=Math.hypot(dx,dy);
   if(len){const v=(q.boots?195:150)*dt/Math.max(1,len);move(q,dx*v,dy*v,true)}
   if(Number.isFinite(i.angle))q.a=i.angle;
   a.cd-=dt;
   if(i.attack&&a.cd<=0){
    const saved=[p,sel,cd,mouse,shot];p=q;sel=a.sel;mouse=null;
    act();a.cd=cd;a.sel=sel;[p,sel,cd,mouse,shot]=saved;
   }
   q.food=Math.max(0,q.food-dt*.3);if(!q.food)q.hp-=dt*3;
   if(q.food>0)for(const [k,o] of Object.entries(map))if(o.t==='fire'){
    const [u,v]=k.split(',').map(Number);
    if(Math.hypot(q.x-u*T-20,q.y-v*T-20)<80){q.hp=Math.min(100,q.hp+dt*4);break}
   }
   if(q.hp<=0)revive(a);
  }
  mouse=null;
 },
 snapshot(id,version){
  const a=mpActors.get(id);if(!a)return null;
  return {player:a.p,swing:Math.max(0,a.cd),sel:a.sel,day,time,pits,mobs,
   players:Array.from(mpActors.values()).filter(o=>o.id!==id).map(o=>({id:o.id,name:o.name,x:o.p.x,y:o.p.y,a:o.p.a,armor:!!o.p.armor,helmet:!!o.p.helmet,boots:!!o.p.boots,hand:o.p.hand||'hand',sel:o.sel,swing:Math.max(0,o.cd)})),
   ...(version!==globalThis.mapRevision?{map,...(version<0?{trails}:{})}:{}),message:globalThis.lastMessage||''};
 },
 mapJSON(){const types={};for(const k in map)types[k]={t:map[k].t};return JSON.stringify(types)}
};

