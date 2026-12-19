const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('app.js','utf8');
function fixture(ppm){
 const elements=new Map();const get=id=>{if(!elements.has(id))elements.set(id,{value:0,max:id==='slider-light-lines'?3000:50000,textContent:'',scrollIntoView(){}});return elements.get(id);};
 const state={pxPerMeter:ppm,rooms:[]},calc={lampVariants:{},lightLinesShade:'warm'};let toast='';
 const c={Math,Number,blueprintState:state,calcState:calc,document:{getElementById:get},allBlueprintItems:()=>state.rooms.flatMap(r=>r.items),LAMP_VARIANTS_CATALOG:{},syncCategoryCountersUI(){},calculateTotal(){calc.total=calc.lightLinesLengthCm/100*2500;},closeBlueprintPage(){},showToast:s=>toast=s};vm.createContext(c);
 for(const [a,b] of [['blueprintTrackLengthM','blueprintTrackHandles'],['syncProfileSliderControl','applyRecessedTrackLength'],['applyMagneticTrackLength','applyCurtainLength'],['normalizeLedLengthCm','blueprintLedResizeHandles'],['blueprintContainsPoint','nearestBlueprintWall'],['blueprintStripEnds','snapBlueprintLedPoint'],['roomLedRenderSegments','roomContourTone'],['blueprintLightLinesLengthCm','blueprintDimensionsAreVisible'],['applyLightLinesLength','selectLightLinesShade'],['applyBlueprintToCalculator','buildBlueprintSnapshotCanvas']]){vm.runInContext(source.slice(source.indexOf('        function '+a+'('),source.indexOf('        function '+b+'(')),c);}
 const room=(w=6,h=4)=>({vertices:[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>({x:x*ppm,y:y*ppm})),items:[],lightPattern:'none'});
 return {c,state,calc,get,room,toast:()=>toast};
}
for(const ppm of [40,80,160]){
 const {c,state,calc,get,room,toast}=fixture(ppm),r=room(),other=room();r.lightPattern='frame';r.lightLengthCm=300;r.lightHeightCm=200;r.items=[{type:'led_strip',x:3*ppm,y:2*ppm,lengthM:2,angle:0},{type:'led_strip',x:3*ppm,y:2*ppm,lengthM:2,angle:Math.PI}];other.items=[{type:'led_strip',x:3*ppm,y:2*ppm,lengthM:1.5,angle:Math.PI/3}];state.rooms=[r,other];
 assert.equal(c.getBlueprintMetrics().lightLinesLengthCm,1350);c.applyBlueprintToCalculator();assert.equal(calc.lightLinesLengthCm,1350);assert.equal(Number(get('input-light-lines').value),1350);assert.equal(Number(get('light-lines-val-label').textContent),1350);assert.equal(calc.total,33750);assert.equal(calc.lightLinesShade,'warm');assert(toast().includes('1350 см'));c.applyBlueprintToCalculator();assert.equal(calc.lightLinesLengthCm,1350);
 state.rooms=[room()];c.applyBlueprintToCalculator();assert.equal(calc.lightLinesLengthCm,0);
}
{
 const {c,state,room}=fixture(80),r=room();r.vertices=[[0,0],[6,0],[6,4],[4,4],[4,2],[2,2],[2,4],[0,4]].map(([x,y])=>({x:x*80,y:y*80}));r.lightPattern='line';r.lightShiftYCm=100;state.rooms=[r];assert.equal(c.blueprintLightLinesLengthCm(),160);
}
{
 const {c,state,calc,get,room}=fixture(80),r=room(600,4);r.items=[{type:'led_strip',x:300*80,y:2*80,lengthM:600}];state.rooms=[r];c.applyBlueprintToCalculator();assert.equal(calc.lightLinesLengthCm,60000);assert.equal(Number(get('input-light-lines').max),60000);assert.equal(Number(get('slider-light-lines').value),3000);
}
console.log('PASS: presets and rotated free lines summed across rooms, duplicate lines counted once, zoom independent, concave clipping preserved, repeat/empty transfers correct, long estimates not truncated');

module.exports={fixture};
