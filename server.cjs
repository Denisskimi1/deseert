'use strict';
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const readline=require('node:readline');
const ROOT=__dirname, DATA=process.env.DATA_DIR||ROOT;
fs.mkdirSync(DATA,{recursive:true});
const PRIVATE=path.join(ROOT,'.private.json'), STATE=path.join(DATA,'site-settings.json');
const defaults={title:'Пустошь',announcement:'Исследуй огромный мир, собирай ресурсы, открывай чертежи и строй укрытие до наступления ночи.',enabled:true};
function read(file,fallback){try{return JSON.parse(fs.readFileSync(file,'utf8'))}catch{return fallback}}
function write(file,data){const tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data,null,2),{mode:0o600});fs.renameSync(tmp,file)}
async function setup(){
 const old=read(PRIVATE,{});
 const rl=readline.createInterface({input:process.stdin,terminal:false,crlfDelay:Infinity});
 const lines=rl[Symbol.asyncIterator]();
 const ask=async q=>{
  process.stdout.write(q);
  const line=await lines.next();
  if(line.done)throw new Error('Ввод прерван');
  return line.value.trim();
 };
 console.log('Настройка Telegram-бота. Токен хранится только в локальном файле .private.json.');
 console.log('Токен будет виден в окне при вводе. Не делай скриншот с токеном.');
 const entered=await ask('Токен от BotFather'+(old.token?' (Enter — оставить прежний)':'')+': ');
 const token=entered||old.token;
 if(!token||!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)){rl.close();console.error('Неверный формат токена.');process.exitCode=1;return}
 const raw=await ask('Твой числовой Telegram ID'+(old.adminId?' (Enter — оставить прежний)':' (можно оставить пустым для /id)')+': ');
 const adminId=raw||old.adminId||'';
 rl.close();
 if(adminId&&!/^\d+$/.test(adminId)){console.error('ID должен состоять из цифр.');process.exitCode=1;return}
 write(PRIVATE,{token,adminId});console.log('Настройки сохранены. Не отправляй .private.json другим.');
}
function run(){
 const priv=read(PRIVATE,{});
 const token=process.env.BOT_TOKEN||priv.token, adminId=String(process.env.ADMIN_ID||priv.adminId||'');
 let settings={...defaults,...read(STATE,{})};
 const save=()=>write(STATE,settings);
 const rooms=require('./rooms.cjs').createRooms(()=>settings.enabled);
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  res.setHeader('X-Content-Type-Options','nosniff');
  if(pathname.startsWith('/api/rooms/')){rooms.handle(req,res,pathname);return}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
  if(pathname==='/api/config'){
   res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
   res.end(req.method==='HEAD'?'':JSON.stringify(settings));return;
  }
  if(pathname==='/health'){res.writeHead(200,{'Content-Type':'text/plain'});res.end('ok');return}
  if(pathname==='/'||pathname==='/index.html'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});
   if(req.method==='HEAD')res.end();else fs.createReadStream(path.join(ROOT,'index.html')).pipe(res);return;
  }
  res.writeHead(404);res.end('Not found');
 });
 const port=Number(process.env.PORT||10000),host=process.env.HOST||'127.0.0.1';
 server.on('upgrade',(req,socket,head)=>rooms.upgrade(req,socket,head));
 server.listen(port,host,()=>{
  if(host==='0.0.0.0'){
   console.log('Телефон и компьютер должны быть в одной доверенной сети Wi-Fi.');
   for(const entries of Object.values(require('node:os').networkInterfaces())){
    for(const net of entries||[])if(net.family==='IPv4'&&!net.internal)
     console.log('Адрес для телефона: http://'+net.address+':'+port);
   }
  }else console.log('Сайт: http://'+host+':'+port);
 });
 async function api(method,body={}){
  const res=await fetch('https://api.telegram.org/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(35000)});
  const data=await res.json();if(!data.ok)throw new Error('Telegram API '+(data.error_code||res.status));return data.result;
 }
 const keyboard={keyboard:[[{text:'/status'},{text:'/open'},{text:'/close'}],[{text:'/help'}]],resize_keyboard:true};
 const help='Команды:\n/status — состояние сайта\n/open — разрешить запуск игры\n/close — остановить новые запуски\n/name Название — изменить заголовок\n/message Текст — изменить описание\n/id — узнать свой ID';
 async function handle(u){
  const m=u.message;if(!m||m.chat?.type!=='private'||typeof m.text!=='string')return;
  const id=String(m.from?.id||''),chat=m.chat.id;
  const [head,...rest]=m.text.trim().split(/\s+/),cmd=head.split('@')[0].toLowerCase(),arg=rest.join(' ');
  const send=(text,admin=false)=>api('sendMessage',{chat_id:chat,text,...(admin?{reply_markup:keyboard}:{})});
  if(cmd==='/id')return send('Твой Telegram ID: '+id);
  if(!adminId||id!==adminId)return send('Управление доступно только владельцу. Для настройки используй /id.');
  if(cmd==='/start'||cmd==='/help')return send(help,true);
  if(cmd==='/status')return send('Название: '+settings.title+'\nЗапуск игры: '+(settings.enabled?'включён':'выключен')+'\nОписание: '+settings.announcement,true);
  if(cmd==='/open'||cmd==='/close'){settings.enabled=cmd==='/open';save();return send(settings.enabled?'Запуск игры включён.':'Новые запуски отключены.',true)}
  if(cmd==='/name'||cmd==='/message'){
   const max=cmd==='/name'?40:240;
   if(!arg||arg.length>max)return send('Укажи текст после команды, до '+max+' символов.');
   settings[cmd==='/name'?'title':'announcement']=arg;save();return send('Настройки обновлены.',true);
  }
  return send(help,true);
 }
 async function poll(){
  if(!token){console.log('Бот не настроен. Запусти setup.cmd.');return}
  try{
   const info=await api('getWebhookInfo');
   if(info.url){console.error('У бота настроен webhook. Удали его в прежнем приложении перед запуском polling.');return}
   const me=await api('getMe');console.log('Бот @'+me.username+' запущен.');
  }catch{console.error('Не удалось подключить Telegram. Проверь токен и сеть.');return}
  let offset=0;
  for(;;){
   try{
    const updates=await api('getUpdates',{offset,timeout:25,allowed_updates:['message']});
    for(const u of updates){await handle(u);offset=u.update_id+1}
   }catch{console.error('Ошибка связи с Telegram. Повтор через 5 секунд.');await new Promise(r=>setTimeout(r,5000))}
  }
 }
 poll();
}
if(process.argv.includes('--setup'))setup().catch(()=>{console.error('Ошибка настройки.');process.exitCode=1});else run();

