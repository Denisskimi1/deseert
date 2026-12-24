'use strict';
const crypto=require('node:crypto');
function upgrade(req,socket,head,onPeer){
 const key=req.headers['sec-websocket-key'];
 if(req.method!=='GET'||req.headers.upgrade?.toLowerCase()!=='websocket'||
    req.headers['sec-websocket-version']!=='13'||typeof key!=='string'||
    !/^[A-Za-z0-9+/]{22}==$/.test(key)){socket.destroy();return}
 const accept=crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
 socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+accept+'\r\n\r\n');
 let buf=Buffer.alloc(0),closed=false,window=Date.now(),count=0;
 function frame(op,data){
  if(closed||socket.destroyed)return false;
  const b=Buffer.isBuffer(data)?data:Buffer.from(data),h=Buffer.alloc(b.length<126?2:4);
  if(b.length>65535||socket.writableLength>262144){close();return false}
  h[0]=128|op;if(h.length===2)h[1]=b.length;else{h[1]=126;h.writeUInt16BE(b.length,2)}
  return socket.write(Buffer.concat([h,b]));
 }
 function close(){if(closed)return;closed=true;socket.destroy()}
 const peer={send:v=>frame(1,JSON.stringify(v)),close,onMessage:()=>{},onClose:()=>{},get congested(){return socket.writableLength>65536}};
 socket.setNoDelay(true);socket.setTimeout(45000,close);
 socket.on('error',close);socket.on('close',()=>{closed=true;peer.onClose()});
 function receive(chunk){
  if(closed)return;buf=Buffer.concat([buf,chunk]);
  while(buf.length>=2){
   const op=buf[0]&15,fin=!!(buf[0]&128),masked=!!(buf[1]&128);let n=buf[1]&127,off=2;
   if(!fin||!masked||(buf[0]&112)||![1,8,9,10].includes(op)){close();return}
   if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);off=4}
   else if(n===127){close();return}
   if(n>16384||(op>=8&&n>125)){close();return}
   if(buf.length<off+4+n)return;
   const mask=buf.subarray(off,off+4),data=Buffer.from(buf.subarray(off+4,off+4+n));
   buf=buf.subarray(off+4+n);for(let i=0;i<n;i++)data[i]^=mask[i%4];
   if(op===8){close();return}
   if(op===9){frame(10,data);continue}
   if(op===10)continue;
   if(Date.now()-window>10000){window=Date.now();count=0}
   if(++count>350){close();return}
   try{peer.onMessage(JSON.parse(data.toString('utf8')))}catch{close();return}
  }
 }
 socket.on('data',receive);onPeer(peer);if(head?.length)receive(head);
}
module.exports={upgrade};
