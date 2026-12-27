const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('app.js','utf8');
function fixture(ppm=80){
 const canvasEvents={},events={},room={id:'r',vertices:[{x:0,y:0},{x:8*ppm,y:0},{x:8*ppm,y:8*ppm},{x:0,y:8*ppm}],items:[],diagonals:[]};
 const state={pxPerMeter:ppm,tool:'led_strip',rooms:[room],activeRoomId:'r',draggingVertexIdx:-1,draggingItemIdx:-1};
 for(const key of ['vertices','items','diagonals'])Object.defineProperty(state,key,{get:()=>room[key],set:v=>room[key]=v});
 const canvas={style:{},getBoundingClientRect:()=>({left:35,top:140}),addEventListener:(type,fn)=>canvasEvents[type]=fn};
 const c={Math,Number,Date,blueprintDimensionsAreVisible:()=>!state.hideDimensions,blueprintState:state,document:{getElementById:()=>canvas},window:{addEventListener:(type,fn)=>events[type]=fn},activeBlueprintRoom:()=>room,blueprintLedResizeHandles:()=>[],selectBlueprintRoom:()=>{},drawBlueprintCanvas:()=>{},showToast:()=>{},setBlueprintTool:t=>{state.tool=t;state.ledStart=null;state.ledPreview=null;},getWallLetterLabel:i=>'ABCD'[i]};
 vm.createContext(c);
 vm.runInContext(source.slice(source.indexOf('        function blueprintOffsetOwner('),source.indexOf('        function updateBlueprintDimensionsButton(')),c);
 vm.runInContext(source.slice(source.indexOf('        function blueprintContainsPoint('),source.indexOf('        function nearestBlueprintWall(')),c);
 vm.runInContext(source.slice(source.indexOf('        function distToSegment('),source.indexOf('        // Сохраняет противоположную')),c);
 vm.runInContext(source.slice(source.indexOf('        function blueprintStripEnds('),source.indexOf('        function applyBlueprintToCalculator(')),c);c.initBlueprintCanvas();
 const touch=(x,y)=>({type:'touchstart',touches:[{clientX:x+35,clientY:y+140}],cancelable:true,preventDefault(){}});
 return {c,state,room,canvasEvents,events,touch};
}

for(const ppm of [40,80,160])for(const input of ['mouse','touch']){
 const {c,state,room,canvasEvents:ev,events,touch}=fixture(ppm);state.tool='move';const track={type:'track',x:3*ppm,y:3*ppm};room.items.push(track);assert.equal(c.blueprintTrackLengthM(track),.8);
 const event=(x,y)=>input==='touch'?touch(x,y):{type:'mousedown',button:0,clientX:x+35,clientY:y+140,cancelable:true,preventDefault(){}};
 const drag=(endIndex,target)=>{const end=c.blueprintTrackEnds(track)[endIndex];const h=c.blueprintTrackHandles(room).sort((a,b)=>Math.hypot(a.x-end.x,a.y-end.y)-Math.hypot(b.x-end.x,b.y-end.y))[0];ev[input==='touch'?'touchstart':'mousedown'](event(h.x,h.y));events[input==='touch'?'touchmove':'mousemove'](event(target.x+h.x-end.x,target.y+h.y-end.y));events[input==='touch'?'touchend':'mouseup']();};
 const a=c.blueprintTrackEnds(track)[0];drag(1,{x:5*ppm,y:3*ppm});assert.equal(track.type,'track');assert(Math.abs(track.lengthM-2.4)<1e-8);let ends=c.blueprintTrackEnds(track);assert(Math.hypot(ends[0].x-a.x,ends[0].y-a.y)<1e-7);
 drag(1,{x:5*ppm,y:5*ppm});assert(Math.abs(track.lengthM-Math.hypot(2.4,2))<1e-8);ends=c.blueprintTrackEnds(track);assert(Math.hypot(ends[0].x-a.x,ends[0].y-a.y)<1e-7);assert(Math.hypot(ends[1].x-5*ppm,ends[1].y-5*ppm)<1e-7);
 const b=ends[1];drag(0,{x:1*ppm,y:2*ppm});ends=c.blueprintTrackEnds(track);assert(Math.hypot(ends[0].x-b.x,ends[0].y-b.y)<1e-7);for(const end of ends){assert(Math.abs(end.x/(ppm/10)-Math.round(end.x/(ppm/10)))<1e-7);assert(Math.abs(end.y/(ppm/10)-Math.round(end.y/(ppm/10)))<1e-7);}
 const before=JSON.stringify(track);drag(1,{x:-100,y:-100});assert.equal(JSON.stringify(track),before);assert.equal(JSON.parse(before).lengthM,track.lengthM);
}
const {fixture:estimateFixture}=require('./test-blueprint-light-estimate.cjs');
{
 const {c,state,calc,get,room}=estimateFixture(80),a=room(),b=room();a.items=[{type:'track',x:160,y:160}];b.items=[{type:'track',x:240,y:160,lengthM:2.5,angle:1}];state.rooms=[a,b];c.LAMP_VARIANTS_CATALOG.track={defaultVariantId:'rail',items:[{id:'rail'},{id:'spot'}]};calc.lampVariants={rail:7,spot:3};c.applyBlueprintToCalculator();assert.equal(calc.magneticTrackLength,3.3);assert.equal(calc.lampVariants.rail,0);assert.equal(calc.lampVariants.spot,3);assert.equal(Number(get('input-magnetic-track').value),3.3);assert.equal(Number(get('magnetic-track-val-label').textContent),3.3);c.applyBlueprintToCalculator();assert.equal(calc.magneticTrackLength,3.3);state.rooms=[room()];c.applyBlueprintToCalculator();assert.equal(calc.magneticTrackLength,0);
}
assert(!source.includes('room3d-estimate'));
console.log('PASS: mouse/touch stretch and rotate either track end, grid snap, opposite end fixed, room boundary rejection, saved length, legacy defaults, multiroom metre transfer without duplicate rail charge; no 3D estimate button');

module.exports={fixture};
