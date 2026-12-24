'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const script=new vm.Script(fs.readFileSync(path.join(__dirname,'world-core.js'),'utf8'),{filename:'world-core.js'});
class Element{
 constructor(){this.style={};this.children=[];this.classList={toggle(){}};this.width=800;this.height=500;this.clientWidth=800;this.clientHeight=500}
 append(e){this.children.push(e)}
 get lastChild(){return this.children.at(-1)}
 set innerHTML(v){this.children=[]}
 getContext(){return {}}
 blur(){}
}
function createWorld(){
 const elements=new Map(),document={body:new Element(),createElement:()=>new Element(),getElementById(id){if(!elements.has(id))elements.set(id,new Element());return elements.get(id)}};
 const context=vm.createContext({document,window:{addEventListener(){}},siteStore:{getItem:()=>null,setItem(){},removeItem(){}},performance,HTMLButtonElement:class{},setInterval(){},requestAnimationFrame(){}});
 script.runInContext(context,{timeout:5000});
 const world=context.roomWorld,history=new Map();let previous='',revision=0,checked=0,current={};
 function refresh(){
  const now=Date.now();if(now-checked<150)return;checked=now;
  const json=world.mapJSON();
  if(json===previous)return;
  previous=json;current=JSON.parse(json);context.mapRevision=++revision;
  history.set(revision,current);while(history.size>24)history.delete(history.keys().next().value);
 }
 function mapFor(v){
  if(v===revision)return {revision};
  const old=history.get(v);
  if(!old)return {revision,map:current};
  const set={},del=[];
  for(const k in current)if(!old[k]||old[k].t!==current[k].t)set[k]=current[k];
  for(const k in old)if(!current[k])del.push(k);
  return {revision,patch:{set,del}};
 }
 refresh();return {world,refresh,mapFor,get revision(){return revision}};
}
module.exports={createWorld};
