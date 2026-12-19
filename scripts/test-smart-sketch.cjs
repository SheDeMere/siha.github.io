const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env=vm.createContext({structuredClone,console});
for(const f of ['sketch-geometry','sketch-ink','sketch-project','sketch'])vm.runInContext(fs.readFileSync(f+'.js','utf8'),env);
const [G,R,S,V,I,A]=vm.runInContext('[SketchGeometry,SketchStrokes,SketchSolver,SketchValidator,SketchInk,SketchAssociation]',env);
const stroke=(coords,tool='pencil')=>({tool,p:coords.map(([x,y])=>({x,y}))});
const close=p=>stroke([...p,p[0]]);
const near=(x,y,tol=.001)=>assert(Math.abs(x-y)<tol,x+' != '+y);
const rect=[[0,0],[400,0],[400,300],[0,300]];
const cases=[
  rect,
  [[0,0],[400,0],[400,180],[150,180],[150,300],[0,300]],
  [[0,0],[100,0],[100,180],[250,180],[250,0],[400,0],[400,300],[0,300]],
  [[50,0],[310,0],[400,300],[0,300]],
  [[0,0],[390,20],[330,100],[410,240],[170,210],[10,300]],
  [[0,0],[60,0],[60,32],[130,32],[130,0],[200,0],[200,-30],[260,-30],[260,0],[400,0],[400,300],[0,300]],
  [...Array.from({length:24},(_,i)=>[i*30,i%2*20]),[690,300],[0,300]]
];
for(const points of cases){
  const g=R.recognize([close(points)]);assert.equal(g.faces[0].length,points.length);assert.equal(V.check(g),'');
  const area=points.reduce((s,[x,y],i)=>s+(x+points.at(i-1)[0])*(y-points.at(i-1)[1])/2,0);
  near(G.metrics(g,g.faces[0]).area,area);
  const locks=S.targets(g).map(c=>({...c,value:S.measure(g,c)*(c.kind==='angle'?1:10)}));
  const result=S.solve(g,locks,true);assert.equal(result.bad.length,0);assert.equal(result.missing,0);
  near(G.metrics(result.g,g.faces[0]).area,area*100);
}
const g=R.recognize([close(rect)]),fields=S.targets(g);
const locks=[{...fields[0],value:5000},{...fields[1],value:2750},...fields.slice(4).map(c=>({...c,value:90}))];
const solved=S.solve(g,locks,true);
assert.equal(solved.missing,0);assert.equal(solved.bad.length,0);near(G.metrics(solved.g,g.faces[0]).area,13750000,.1);
assert(S.solve(g,locks.slice(0,2),true).missing>0);
assert(S.solve(g,[...locks,{...fields[2],value:4980}],true).bad.length>0);
const related=S.solve(g,[locks[0],locks[1],{kind:'parallel',ids:[0,1,2,3]},{kind:'perp',ids:[0,1,1,2]},{kind:'parallel',ids:[1,2,3,0]}],true);
assert.equal(related.missing,0);assert.equal(related.bad.length,0);
const arc=Array.from({length:41},(_,i)=>[200-200*Math.cos(Math.PI*i/40),-200*Math.sin(Math.PI*i/40)]);
const curved=R.recognize([close([...arc,...rect.slice(2)])]);
assert.equal(curved.faces[0].length,4);near(G.metrics(curved,curved.faces[0]).area,120000+20000*Math.PI);
const radius=S.targets(curved).find(c=>c.kind==='radius');
near(S.measure(S.solve(curved,[{...radius,value:3050}]).g,radius),3050);
const flat=R.recognize([close(rect),stroke([[200,3],[200,299]],'line'),stroke([[1,150],[400,150]],'line')]);
assert.equal(flat.faces.length,4);near(flat.faces.reduce((s,f)=>s+G.metrics(flat,f).area,0),120000);
const column=R.recognize([close(rect),close([[100,100],[180,100],[180,180],[100,180]]),stroke([[280,0],[280,150]])]);
assert.equal(column.holes.filter(Boolean).length,1);assert.equal(column.extra.length,1);
const diag=R.recognize([close(rect),stroke([[1,2],[398,299]])]);assert.equal(diag.diags.length,1);
near(S.measure(diag,S.targets(diag).find(c=>c.kind==='diag')),500);
assert.throws(()=>R.recognize([stroke(rect)]));
const arcRooms=R.recognize([close([...arc,...rect.slice(2)]),stroke([[200,-201],[200,300]],'line')]);
assert.equal(arcRooms.faces.length,2);
near(arcRooms.faces.reduce((sum,f)=>sum+G.metrics(arcRooms,f).area,0),120000+20000*Math.PI);
const round=R.recognize([close(rect),stroke(Array.from({length:65},(_,i)=>[120+40*Math.cos(i*Math.PI/32),120+40*Math.sin(i*Math.PI/32)]))]);
assert.equal(round.holes.filter(Boolean).length,1);near(G.metrics(round,round.faces[1]).area,1600*Math.PI);
for(const [text,value] of Object.entries({'350':3500,'3500 мм':3500,'350 см':3500,'3,5 м':3500,'3.5 м':3500,'90°':90,'45°':45,'120°':120}))near(I.parse(text,'см').value,value);
assert(!I.parse('3?5','см'));assert(!I.read([[{x:0,y:0}]]).text);
const ink=[[[0,1],[9,0],[5,4],[9,6],[8,9],[1,9]],[[9,0],[1,0],[0,4],[6,4],[9,6],[8,9],[0,9]],[[2,0],[7,0],[9,2],[9,7],[7,9],[2,9],[0,7],[0,2],[2,0]]];
for(const theta of [0,.62,Math.PI/2,2.1,-.9]){
  const paths=ink.map((path,i)=>path.map(([x,y])=>({x:(x+i*14)*Math.cos(theta)-y*Math.sin(theta),y:y*Math.cos(theta)+(x+i*14)*Math.sin(theta)})));
  assert.equal(I.read(paths).text,'350');
}
assert.equal(A.match(g,fields,{center:{x:200,y:15},theta:0,text:'350'},[]),fields[0]);
assert.equal(A.match(g,fields,{center:{x:200,y:15},theta:0,text:'350'},[stroke([[200,15],[400,150]])]),fields[1]);
const digits=['207092977929071220','045059','01108092940999','0190549386581907','600699/7079','900004549598691908','801007197998945404','009029','4091930619799754031040','95908020021464937919','0415999660','2050809896593906080120','9010041979','0900449099'];
for(const word of ['350','3500','3.5м','350см','3500мм','45°','90°','120°']){
const handwriting=[...word].flatMap((c,i)=>digits['0123456789.°см'.indexOf(c)].split('/').map(path=>path.match(/../g).map(a=>({x:i*15+(c==='.'?0:c==='°'?+a[0]/3:+a[0]),y:c==='.'?9:c==='°'?+a[1]/3:+a[1]}))));
assert.equal(I.read(handwriting).text,word)}
const marked=A.separate([close(rect),...ink.map((path,i)=>stroke(path.map(([x,y])=>[x*3+i*42+90,y*3-50])))]);
assert.equal(marked.walls.length,1);assert.equal(marked.groups.length,1);
function shake(points,amp=5){
  const coords=[];
  points.forEach(([x,y],i)=>{
    const [u,v]=points[(i+1)%points.length],n=Math.ceil(Math.hypot(u-x,v-y)/4);
    for(let k=0;k<n;k++){
      const j=coords.length;
      coords.push([x+(u-x)*k/n+amp*Math.sin(j*2.35)+3*Math.cos(.16*j),y+(v-y)*k/n+amp*Math.cos(j*2.61)+4*Math.sin(.11*j)]);
    }
  });
  coords.push([points[0][0]+5,points[0][1]+3]);return {...stroke(coords),eps:2.4};
}
const niche=[[0,0],[150,0],[150,60],[250,60],[250,0],[400,0],[400,300],[0,300]];
for(const shape of [rect,cases[1],niche,cases[3],cases[5]]){
 for(const amp of [2,5,8]){
  const s=shake(shape,amp);
  const graph=R.recognize([s]);
  assert.equal(graph.faces[0].length,shape.length);
  assert.equal(graph.p.length,shape.length);
  assert.equal(Object.keys(graph.arcs).length,0);
  assert.equal(V.check(graph),'');
  if(shape===rect||shape===cases[1]||shape===niche){
    for(const [a,b] of G.edges(graph))near(Math.min(Math.abs(graph.p[a].x-graph.p[b].x),Math.abs(graph.p[a].y-graph.p[b].y)),0);
  }
  if(shape===cases[3])assert(Math.abs(graph.p[1].x-graph.p[2].x)>50);
 }
}
const gap=R.recognize([[[0,0],[200,4]],[[204,6],[395,3]],[[400,8],[401,299]],[[395,305],[3,301]],[[1,296],[3,6]]].map(p=>stroke(p)));
assert.equal(gap.p.length,4);assert.equal(gap.faces.length,1);
const bowed=R.spans(stroke(Array.from({length:151},(_,i)=>[4*i,12*Math.sin(i*Math.PI/150)+3*Math.sin(i*2)])));
assert.equal(bowed.length,1);assert.equal(bowed[0][2],0);
const preliminary=S.plan(g,[]);
assert.equal(preliminary.missing,2);assert(preliminary.g.approximate);
assert.equal(S.plan(g,locks.slice(0,1)).missing,1);
const dimensioned=S.plan(g,locks.slice(0,2));
assert.equal(dimensioned.missing,0);near(G.metrics(dimensioned.g,g.faces[0]).area,13750000,.1);
const override=S.plan(g,[{...fields[4],value:103}]);
near(S.measure(override.g,fields[4]),103);
const corner=vm.runInContext('sketchCorner',env);
const split=corner(g,[0,1],{u:.4});
assert.equal(split.faces[0].length,5);
const restored=corner(split,null,null,4);
assert.equal(restored.p.length,4);
near(G.metrics(restored,restored.faces[0]).area,120000);
assert.throws(()=>corner({...g,locks},null,null,0));
env.solution={...solved.g,locks};env.multi=flat;
vm.runInContext(`
const blueprintState={pxPerMeter:80};
function setBlueprintTool(){}function selectBlueprintRoom(){}function fitBlueprintRooms(){}function persistBlueprintDraft(){}function showToast(){}function drawBlueprintCanvas(){}
SketchProject.install(solution);
blueprintState.rooms=JSON.parse(JSON.stringify(blueprintState.rooms));
if(SketchProject.graph().locks.length!==6)throw Error('locks');
SketchProject.drag(blueprintState.rooms[0],1,240,100);
if(Math.abs(SketchProject.metrics(blueprintState.rooms[0]).area-13.75)>.001)throw Error('drag');
SketchProject.install(multi);
SketchProject.topology(blueprintState.rooms[0],0,{x:6,y:0});
if(blueprintState.rooms[0].vertices.length!==5)throw Error('split');
SketchProject.detach(blueprintState.rooms[0]);
if(SketchProject.graph().faces.length!==3)throw Error('detach');
`,env);
console.log('PASS Smart Sketch geometry, constraints, input, shared rooms and editing');
