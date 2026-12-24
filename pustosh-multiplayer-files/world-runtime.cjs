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
 const world=context.roomWorld;let previous='',revision=0;
 function refresh(){
  const json=world.mapJSON();
  if(json!==previous){previous=json;context.mapRevision=++revision}
 }
 refresh();
 return {world,refresh,get revision(){return revision}};
}
module.exports={createWorld};
