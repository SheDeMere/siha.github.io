const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync((process.argv[2]||process.cwd())+'/room3d-power.js','utf8');
let clock=0,next=1,frames=0,begun=0,ended=0;const jobs=new Map();
const target=()=>{const listeners=new Map();return {listeners,addEventListener:(n,f)=>{if(!listeners.has(n))listeners.set(n,new Set());listeners.get(n).add(f);},removeEventListener:(n,f)=>listeners.get(n)?.delete(f),emit(n,event={}){for(const f of listeners.get(n)||[])f(event);}};};
const win=target(),doc=target(),overlay=target();doc.hidden=false;
function schedule(fn,delay){const id=next++;jobs.set(id,{fn,time:clock+delay});return id;}
function advance(ms){const end=clock+ms;let count=0;while(true){const list=[...jobs].sort((a,b)=>a[1].time-b[1].time),job=list[0];if(!job||job[1].time>end)break;if(++count>10000)throw Error('Runaway scheduling');clock=job[1].time;jobs.delete(job[0]);job[1].fn();}clock=end;}
const c={window:win,document:doc,performance:{now:()=>clock},setTimeout:schedule,clearTimeout:id=>jobs.delete(id),requestAnimationFrame:fn=>schedule(fn,16.67),cancelAnimationFrame:id=>jobs.delete(id),Math,Set};
vm.createContext(c);vm.runInContext(source,c);
const engine={beginFrame:()=>begun++,endFrame:()=>ended++,resize:()=>{}};
let dataCallback;const scene={render:()=>frames++,executeWhenReady:fn=>fn(),onDataLoadedObservable:{add:fn=>(dataCallback=fn),remove:()=>{dataCallback=null;}}};
const dispose=win.createRoom3DPowerScheduler({engine,scene,overlay});advance(2000);const initial=frames;advance(60000);assert.equal(frames,initial);assert.equal(jobs.size,0);
overlay.emit('pointerdown',{pointerId:1,target:{tagName:'CANVAS'}});advance(1000);assert(frames-initial<=31);assert(frames>initial);overlay.emit('pointermove',{buttons:1,target:{tagName:'CANVAS'}});win.emit('pointerup',{pointerId:1});advance(1000);const stopped=frames;advance(60000);assert.equal(frames,stopped);
doc.hidden=true;doc.emit('visibilitychange');overlay.emit('input');advance(10000);assert.equal(frames,stopped);assert.equal(jobs.size,0);
doc.hidden=false;doc.emit('visibilitychange');advance(1000);assert(frames>stopped);
const beforeKey=frames;win.emit('keydown',{code:'KeyW',target:{tagName:'CANVAS'}});advance(1000);assert(frames>beforeKey);win.emit('keyup',{code:'KeyW'});advance(1000);
win.emit('blur');const blurred=frames;overlay.emit('input');advance(2000);assert.equal(frames,blurred);win.emit('focus');advance(1000);assert(frames>blurred);
// A lost touch capture used to leave a continuous renderer running indefinitely.
const canvasTarget={tagName:'CANVAS'};
overlay.emit('pointerdown',{pointerId:7,target:canvasTarget});
overlay.emit('lostpointercapture',{pointerId:7,target:canvasTarget});advance(2000);
let idle=frames;advance(10000);assert.equal(frames,idle);assert.equal(jobs.size,0);
// Hovering a mouse/pen or typing unrelated keys must not repaint the 3D canvas.
for(let i=0;i<100;i++){overlay.emit('pointermove',{buttons:0,target:canvasTarget});win.emit('keyup',{code:'KeyX'});advance(20);}
assert.equal(frames,idle);assert.equal(jobs.size,0);
// Holding still after touching the canvas must also settle, even without pointerup.
overlay.emit('pointerdown',{pointerId:8,target:canvasTarget});advance(2000);idle=frames;advance(10000);assert.equal(frames,idle);
// Joystick motion continuously renders, then stops at its centre/release.
overlay.emit('room3d-motion',{detail:{active:true}});const moving=frames;advance(1000);assert(frames>moving);assert(frames-moving<=31);
overlay.emit('room3d-motion',{detail:{active:false}});advance(2000);idle=frames;advance(10000);assert.equal(frames,idle);assert.equal(jobs.size,0);
overlay.emit('room3d-motion',{detail:{active:true}});advance(100);win.emit('pagehide');idle=frames;advance(10000);assert.equal(frames,idle);assert.equal(jobs.size,0);win.emit('pageshow');advance(2000);
console.log('PASS: lost capture and stationary touch settle; hover/typing render zero frames; joystick and page lifecycle stop correctly');
dataCallback();advance(1000);dispose();assert.equal(jobs.size,0);assert.equal(dataCallback,null);
for(const t of [win,doc,overlay])assert([...t.listeners.values()].every(s=>s.size===0));
const closed=frames;overlay.emit('input');advance(60000);assert.equal(frames,closed);assert.equal(begun,frames);assert.equal(ended,frames);
console.log('PASS: idle 3D renders zero frames for 60 seconds; interaction below 30 FPS; hidden/blurred rendering stops; focus and changes resume; close removes all timers/listeners');
