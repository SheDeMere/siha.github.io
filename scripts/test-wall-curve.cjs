const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const state={pxPerMeter:100,rooms:[]};
const env=vm.createContext({blueprintState:state,structuredClone});
for(const f of ['sketch-geometry.js','sketch-project.js'])vm.runInContext(fs.readFileSync(f,'utf8'),env);
const [C,G]=vm.runInContext('[WallCurve,SketchGeometry]',env);
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y);
for(const reversed of [false,true]){
  const room={vertices:[{x:0,y:0},{x:400,y:0},{x:400,y:300},{x:0,y:300}],items:[]};
  if(reversed)room.vertices.reverse();
  for(const rise of [40,-30.5,0,200]){
    assert.equal(C.apply(C.data(room,0),rise),'');
    const d=C.data(room,0);
    near(d.rise,rise);near(d.handle.y,reversed?300+rise:-rise);
    const {points,indices}=C.contour(room);
    assert.equal(points[indices[1]],room.vertices[1]);
    if(rise)assert(points.length>4);
    near(C.data(JSON.parse(JSON.stringify(room)),0).rise,rise);
  }
  near(C.length(room,0),200*Math.PI);
  assert(C.apply(C.data(room,0),201));
  assert.equal(C.apply(C.data(room,0),0),'');
  room.items.push({type:'window',wallIdx:0});
  assert(C.apply(C.data(room,0),20));
}
const g={p:[{x:0,y:0},{x:4000,y:0},{x:4000,y:3000},{x:0,y:3000}],faces:[[0,1,2,3]],arcs:{},locks:[],diags:[],extra:[],holes:[false]};
const room={vertices:g.p.map(p=>({x:p.x/10,y:p.y/10})),items:[],smart:{index:0,graph:g}};
state.rooms=[room];
assert.equal(C.apply(C.data(room,0),-35.5),'');
near(C.data(room,0).rise,-35.5);
assert(G.metrics(g,g.faces[0]).area<12000000);
g.locks.push({kind:'length',ids:[0,1]});
assert(C.apply(C.data(room,0),50));
near(C.data(room,0).rise,-35.5);
console.log('PASS wall curves, both windings, openings, Smart Sketch and locks');
