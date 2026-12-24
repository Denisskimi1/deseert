'use strict';
const crypto=require('node:crypto'),{createWorld}=require('./world-runtime.cjs'),{upgrade}=require('./fast-socket.cjs');
const CODE='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function createRooms(enabled){
 const rooms=new Map(),limits=new Map();let last=Date.now();
 const token=()=>crypto.randomBytes(24).toString('hex');
 const code=()=>Array.from({length:6},()=>CODE[crypto.randomInt(CODE.length)]).join('');
 const reply=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))};
 const name=v=>String(typeof v==='string'?v:'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,18)||'Игрок';
 function sameOrigin(req){try{return !req.headers.origin||new URL(req.headers.origin).host===req.headers.host}catch{return false}}
 function add(r,n){
  const id=crypto.randomBytes(8).toString('hex'),secret=token();
  r.users.set(secret,{id,name:n,seen:Date.now(),seq:0,message:'',peer:null});r.sim.world.add(id,n);
  return {code:r.code,token:secret,id};
 }
 function find(d){const r=rooms.get(String(d.code||'').toUpperCase().trim());return [r,r?.users.get(String(d.token||''))]}
 function input(v={}){return {
  dx:Number.isFinite(v.dx)?Math.max(-1,Math.min(1,v.dx)):undefined,dy:Number.isFinite(v.dy)?Math.max(-1,Math.min(1,v.dy)):undefined,
  up:v.up===true,down:v.down===true,left:v.left===true,right:v.right===true,attack:v.attack===true,
  angle:Number.isFinite(v.angle)?Math.max(-Math.PI*2,Math.min(Math.PI*2,v.angle)):0
 }}
 function apply(r,u,d){
  u.seen=r.last=Date.now();r.sim.world.input(u.id,input(d.input||{}));
  if(Array.isArray(d.commands))for(const c of d.commands.slice(0,16)){
   if(!c||!Number.isSafeInteger(c.seq)||c.seq!==u.seq+1)continue;
   if(['craft','use','milk','hit','study'].includes(c.type)&&(c.key===undefined||typeof c.key==='string'&&c.key.length<32)){
    const m=r.sim.world.command(u.id,c);if(m)u.message=String(m).slice(0,150);
   }
   u.seq=c.seq;
  }
 }
 function state(r,u,revision){
  r.sim.refresh();
  const s=r.sim.world.snapshot(u.id,revision);delete s.map;
  s.mobs=s.mobs.map(({id,t,x,y,a})=>({id,t,x,y,a}));
  if(revision>=0)delete s.pits;
  const result={...s,...r.sim.mapFor(revision),ack:u.seq,message:u.message};
  u.message='';return result;
 }
 function tick(){
  const now=Date.now(),dt=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
  for(const [key,r] of rooms){
   for(const [t,u] of r.users)if(now-u.seen>25000){u.peer?.close();r.sim.world.remove(u.id);r.users.delete(t)}
   if(!r.users.size){rooms.delete(key);continue}
   r.sim.world.tick(dt);
   if(now-r.sent>=95){r.sent=now;
    for(const u of r.users.values())if(u.peer&&!u.peer.congested){
     const s=state(r,u,u.revision);u.peer.send({type:'state',...s});u.revision=s.revision;
    }
   }
  }
  for(const [k,v] of limits)if(now-v.start>60000)limits.delete(k);
 }
 setInterval(tick,50).unref();
 function process(req,res,route,d){
  if(!enabled())return reply(res,503,{error:'Запуск игры временно закрыт.'});
  if(route==='create'||route==='join'){
   const ip=req.socket.remoteAddress||'unknown',now=Date.now(),l=limits.get(ip)||{start:now,n:0};
   if(now-l.start>60000){l.start=now;l.n=0}l.n++;limits.set(ip,l);
   if(l.n>20)return reply(res,429,{error:'Слишком много попыток. Подожди минуту.'});
   if(route==='create'){
    if(rooms.size>=12)return reply(res,503,{error:'Все комнаты заняты.'});
    let c;do{c=code()}while(rooms.has(c));
    const r={code:c,sim:createWorld(),users:new Map(),last:now,sent:0};rooms.set(c,r);
    return reply(res,200,add(r,name(d.name)));
   }
   const r=rooms.get(String(d.code||'').toUpperCase().trim());
   if(!r)return reply(res,404,{error:'Комната не найдена.'});
   if(r.users.size>=4)return reply(res,409,{error:'В комнате уже 4 игрока.'});
   return reply(res,200,add(r,name(d.name)));
  }
  const [r,u]=find(d);if(!r||!u)return reply(res,404,{error:'Комната закрыта. Создай комнату заново.'});
  if(route==='leave'){u.peer?.close();r.sim.world.remove(u.id);r.users.delete(d.token);if(!r.users.size)rooms.delete(r.code);return reply(res,200,{ok:true})}
  if(route!=='sync')return reply(res,404,{error:'Нет такой команды.'});
  apply(r,u,d);return reply(res,200,state(r,u,Number.isSafeInteger(d.revision)?d.revision:-1));
 }
 function handle(req,res,pathname){
  if(req.method!=='POST')return reply(res,405,{error:'Используй POST.'});
  if(!sameOrigin(req))return reply(res,403,{error:'Запрещено.'});
  let body='',large=false;
  req.on('data',chunk=>{if(large)return;body+=chunk;if(body.length>8192){large=true;reply(res,413,{error:'Слишком большой запрос.'})}});
  req.on('end',()=>{if(large)return;try{
   const d=JSON.parse(body||'{}');if(!d||typeof d!=='object'||Array.isArray(d))throw Error();
   process(req,res,pathname.slice('/api/rooms/'.length),d);
  }catch{if(!res.headersSent)reply(res,400,{error:'Не удалось обработать запрос.'})}});
 }
 function socket(req,sock,head){
  if(req.url!=='/api/rooms/socket'||!sameOrigin(req)||!enabled()){sock.destroy();return}
  upgrade(req,sock,head,peer=>{
   let r,u;const timeout=setTimeout(()=>peer.close(),5000).unref();
   peer.onClose=()=>{clearTimeout(timeout);if(u?.peer===peer)u.peer=null};
   peer.onMessage=d=>{
    if(!d||typeof d!=='object'){peer.close();return}
    if(!u){
     if(d.type!=='auth'){peer.close();return}
     [r,u]=find(d);if(!r||!u){peer.send({type:'error',error:'Комната закрыта.'});setTimeout(()=>peer.close(),50);return}
     clearTimeout(timeout);u.peer?.close();u.peer=peer;u.seen=Date.now();u.revision=Number.isSafeInteger(d.revision)?d.revision:-1;return;
    }
    if(d.type==='ping'){u.seen=Date.now();peer.send({type:'pong',t:d.t});return}
    if(d.type==='input')apply(r,u,d);
   };
  });
 }
 return {handle,upgrade:socket};
}
module.exports={createRooms};
