const assert=require('assert');
const {fixture}=require('./test-track-editing.cjs');
for(const ppm of [40,80,160])for(const type of ['track','led_strip']){
 const {c,state,room}=fixture(ppm),item={type,x:3*ppm,y:3*ppm,angle:.61,lengthM:type==='track'?.8:1};room.items.push(item);
 const start=(type==='track'?c.blueprintTrackEnds(item):c.blueprintStripEnds(item))[0];
 assert(c.resizeBlueprintLinearItem(room,item,234.5));assert.equal(item.type,type);assert(Math.abs(item.lengthM-2.345)<1e-10);assert(Math.abs(item.angle-.61)<1e-10);
 const ends=type==='track'?c.blueprintTrackEnds(item):c.blueprintStripEnds(item);assert(Math.hypot(ends[0].x-start.x,ends[0].y-start.y)<1e-8);
 const before=JSON.stringify(item);for(const length of [NaN,Infinity,-5,0,100000]){assert(!c.resizeBlueprintLinearItem(room,item,length));assert.equal(JSON.stringify(item),before);}
 assert(c.resizeBlueprintLinearItem(room,item,type==='track'?10:1));assert.equal(JSON.parse(JSON.stringify(item)).type,type);
 state.hideDimensions=true;c.editBlueprintLinearItem(room,item); // must return without creating a dialog
}
for(const inputType of ['mouse','touch']){
 const {c,state,room,canvasEvents,events,touch}=fixture(80);state.tool='move';const item={type:'track',x:200,y:200};room.items.push(item);state.linearLabelBounds=[{roomId:'r',item,x:160,y:210,w:80,h:28}];let opened=0;c.editBlueprintLinearItem=(r,i)=>{assert.equal(r,room);assert.equal(i,item);opened++;};
 if(inputType==='touch'){canvasEvents.touchstart(touch(200,225));canvasEvents.mousedown({type:'mousedown',button:0,clientX:235,clientY:365});assert.equal(opened,1);}else{canvasEvents.mousedown({type:'mousedown',button:0,clientX:235,clientY:365});assert.equal(opened,1);}
}
{
 const {c,room}=fixture(80),item={type:'led_strip',x:240,y:240,lengthM:1,angle:0};room.items.push(item);let removed=0,error='';
 const input={value:'20000',setCustomValidity(v){error=v;},checkValidity:()=>true,reportValidity(){},focus(){},select(){}};
 const apply={},cancel={},overlay={querySelector:s=>s==='input'?input:s==='[data-apply]'?apply:cancel,remove(){removed++;}};c.document.createElement=()=>overlay;c.document.body={appendChild(){}};
 c.editBlueprintLinearItem(room,item);const before=JSON.stringify(item);apply.onclick();assert(error.includes('комнаты'));assert.equal(removed,0);assert.equal(JSON.stringify(item),before);
 input.value='123.4';input.oninput();assert.equal(error,'');input.onkeydown({key:'Enter',preventDefault(){}});assert.equal(removed,1);assert(Math.abs(item.lengthM-1.234)<1e-10);
}
console.log('PASS: exact fractional track/LED lengths at every zoom, fixed start and heading, limits and walls, hidden dimensions, mouse/touch label opens once, validation error and Enter apply');
