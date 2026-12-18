const fs=require('fs'),vm=require('vm'),assert=require('assert');
const target=()=>{const events=new Map();return {style:{setProperty(){}},classList:{add(){}},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),addEventListener(n,f){if(!events.has(n))events.set(n,new Set());events.get(n).add(f);},removeEventListener(n,f){events.get(n)?.delete(f);},emit(n,e){for(const f of events.get(n)||[])f(e);},remove(){}};};
class Vector3{constructor(x,y,z){Object.assign(this,{x,y,z});}clone(){return new Vector3(this.x,this.y,this.z);}copyFrom(v){Object.assign(this,v);}}
const win=target(),doc=target(),canvas=target(),overlay=target(),stick=target(),controls=target(),motion=[];
controls.querySelector=()=>stick;doc.createElement=()=>controls;overlay.appendChild=()=>{};overlay.dispatchEvent=e=>motion.push(e.detail.active);
const scene={onBeforeRenderObservable:{add(fn){this.fn=fn;return fn;},remove(){this.fn=null;}},getEngine:()=>({getDeltaTime:()=>16})};
const camera={position:new Vector3(3,1,3),rotation:new Vector3(0,0,0),setTarget(){}};
vm.runInNewContext(fs.readFileSync('room3d-controls.js','utf8'),{window:win,document:doc,navigator:{userAgent:'Android'},CustomEvent:class{constructor(type,options){this.type=type;Object.assign(this,options);}},Math,Set});
const dispose=win.createRoom3DControls({B:{Vector3},camera,canvas,scene,overlay,points:[{x:0,z:0},{x:8,z:0},{x:8,z:8},{x:0,z:8}],height:3,lookAt:{x:4,z:4}});
const event=(x,y)=>({pointerId:1,clientX:x,clientY:y,preventDefault(){}});
stick.emit('pointerdown',event(50,50));assert.deepEqual(motion,[]);
stick.emit('pointermove',event(80,50));assert.deepEqual(motion,[true]);const x=camera.position.x;scene.onBeforeRenderObservable.fn();assert(camera.position.x>x);
stick.emit('pointermove',event(50,50));assert.deepEqual(motion,[true,false]);const stoppedX=camera.position.x;scene.onBeforeRenderObservable.fn();assert.equal(camera.position.x,stoppedX);
stick.emit('pointermove',event(80,50));stick.emit('lostpointercapture',event(80,50));assert.deepEqual(motion,[true,false,true,false]);scene.onBeforeRenderObservable.fn();assert.equal(camera.position.x,stoppedX);
stick.emit('pointerdown',event(80,50));dispose();assert.equal(motion.at(-1),false);assert.equal(scene.onBeforeRenderObservable.fn,null);
console.log('PASS: Android joystick moves camera, centres without continuous rendering, stops on lost capture and disposal');
