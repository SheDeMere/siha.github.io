// Nearest-prototype classifier. Resampling and symmetric point distances make stroke order irrelevant.
const SketchInk=(()=>{
  const {dist,mix,dir}=SketchGeometry;
  const forms={
    '0':['207092977929071220','2050809896593906080120','508191984919011050'],
    '1':['031019','045059','035059/2999','5059'],
    '2':['0210609193080999','031070929409997507'],
    '3':['0190549386581907','019043738697691908','02107092549597691908'],
    '4':['600699/7079','000599/7079','700699/7079'],
    '5':['900004549598691908','902014639598792908'],
    '6':['801007197998945404','701006197998946404'],
    '7':['009029','009039/2585','029019'],
    '8':['4091930619799754031040','5092930719699754032050'],
    '9':['9585140110809929','95908020021464937919','059580200315759299'],
    'м':['0900449099','0910558099','0901549199'],
    'с':['9010041979','9120053988']
  };
  function bounds(p){
    let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
    for(const a of p){x=Math.min(x,a.x);y=Math.min(y,a.y);r=Math.max(r,a.x);b=Math.max(b,a.y)}
    return {x,y,r,b,w:r-x,h:b-y,c:{x:(x+r)/2,y:(y+b)/2}};
  }
  function normalize(paths){
    const box=bounds(paths.flat()),s=Math.max(box.w,box.h,.01),points=[];
    for(const path of paths){
      for(let i=0;i<path.length;i++){
        const a=path[i],b=path[i+1]||a,n=Math.max(1,Math.ceil(24*dist(a,b)/s));
        for(let j=0;j<n;j++){
          const q=mix(a,b,j/n);points.push({x:(q.x-box.c.x)/s,y:(q.y-box.c.y)/s});
        }
      }
    }
    return points.filter((_,i)=>i%Math.ceil(points.length/54)===0);
  }
  const model=Object.entries(forms).flatMap(([char,rows])=>rows.map(row=>({
    char,p:normalize(row.split('/').map(s=>s.match(/../g).map(pair=>({x:+pair[0],y:+pair[1]}))))
  })));
  function loss(a,b){
    let total=0;
    for(const q of a){
      let best=2;
      for(const v of b)best=Math.min(best,(q.x-v.x)**2+(q.y-v.y)**2);
      total+=best;
    }
    return total/a.length;
  }
  function classify(paths){
    const p=normalize(paths);
    const scores=model.map(m=>({char:m.char,error:loss(p,m.p)+loss(m.p,p)})).sort((a,b)=>a.error-b.error);
    return scores[0];
  }
  function read(paths){
    const points=paths.flat(),box=bounds(points);
    if(!points.length||Math.max(box.w,box.h)<2)return {text:'',center:box.c,theta:0};
    const centers=paths.map(p=>bounds(p).c);
    let angle=0;
    if(centers.length>1){
      let largest=0;
      for(let i=0;i<centers.length;i++)for(let j=i+1;j<centers.length;j++){
        const d=dist(centers[i],centers[j]);if(d>largest){angle=dir(centers[i],centers[j]);largest=d}
      }
    }
    const candidates=[];
    for(const delta of [0,-.12,.12,Math.PI,Math.PI-.12,Math.PI+.12,-angle]){
      const t=angle+delta,co=Math.cos(t),si=Math.sin(t);
      const local=paths.map(path=>path.map(p=>({x:p.x*co+p.y*si,y:-p.x*si+p.y*co})));
      const full=bounds(local.flat()),h=full.h||1;
      const groups=[];
      for(const path of local.sort((a,b)=>bounds(a).x-bounds(b).x)){
        const last=groups.at(-1),box=bounds(path);
        if(last&&box.x<bounds(last.flat()).r-.09*h)last.push(path);
        else groups.push([path]);
      }
      let text='',cost=0;
      for(const group of groups){
        const b=bounds(group.flat());
        if(b.h<h*.43&&b.w<h*.46){text+=b.c.y<full.c.y?'°':'.';continue}
        const c=classify(group);text+=c.char;cost+=c.error+Math.max(0,.61-b.h/h)*.05;
      }
      cost/=groups.length;
      if(!parse(text,'см'))cost+=.3;
      if(delta>2)cost+=.003;
      candidates.push({theta:t,text,cost});
    }
    const best=candidates.sort((a,b)=>a.cost-b.cost)[0];
    return {...best,center:box.c,text:best.cost>.038?'':best.text};
  }
  function parse(text,unit){
    const m=String(text).toLowerCase().replace(/\s/g,'').replace(/m/g,'м').replace(/c/g,'с').replace(',','.').match(/^(\d+(?:\.\d+)?)(мм|см|м|°)?$/);
    if(!m)return null;
    const u=m[2]||unit,value=+m[1]*({'мм':1,'см':10,'м':1000,'°':1}[u]);
    return Number.isFinite(value)&&value>0&&(u!=='°'||value<360)?{angle:u==='°',value}:null;
  }
  return {parse,read,bounds,classify};
})();

const SketchAssociation=(()=>{
  const {dir,dist,project,mix}=SketchGeometry;
  function match(g,targets,ink,leaders){
    let p=ink.center;
    // Follow witness and arrow shafts from the text towards their landing point.
    const available=leaders.slice();
    for(let i=0;i<3;i++){
      const options=available.flatMap(s=>[[s.p[0],s.p.at(-1),s],[s.p.at(-1),s.p[0],s]]);
      const next=options.sort(([a],[b])=>dist(p,a)-dist(p,b))[0];
      if(!next||dist(p,next[0])>(i?10:48))break;
      p=next[1];available.splice(available.indexOf(next[2]),1);
    }
    const angle=ink.text.endsWith('°');
    const scores=targets.map(c=>{
      const [a,b]=c.ids.map(i=>g.p[i]);
      let score=dist(p,b);
      if(c.kind!=='angle'){
        score=dist(p,project(p,a,b))+.12*dist(p,mix(a,b,.5))+25*Math.abs(Math.sin(dir(a,b)-ink.theta));
      }
      if(angle!==(c.kind==='angle')||c.kind==='radius')score+=1e5;
      return {c,score};
    }).sort((a,b)=>a.score-b.score);
    return scores[0].c;
  }
  function separate(strokes){
    const walls=[],leaders=[],groups=new Map();
    for(const s of strokes){
      if(s.tool==='ink'){
        if(!groups.has(s.group))groups.set(s.group,[]);
        groups.get(s.group).push(s.p);
      }else if(s.tool==='leader')leaders.push(s);
      else walls.push(s);
    }
    // Isolated runs of small pencil strokes may be handwritten annotations.
    // Never consume a connected wall or a single enclosed column as text.
    const all=SketchInk.bounds(walls.flatMap(s=>s.p)),limit=Math.max(all.w,all.h)*.22;
    const boxes=walls.map(s=>SketchInk.bounds(s.p));
    const sizes=boxes.map(b=>Math.max(b.w,b.h));
    const near=(a,b)=>Math.hypot(Math.max(0,a.x-b.r,b.x-a.r),Math.max(0,a.y-b.b,b.y-a.b));
    const eligible=new Set();
    walls.forEach((s,i)=>{
      if(s.tool!=='pencil'||sizes[i]>limit)return;
      const joins=walls.some((w,j)=>i!==j&&[w.p[0],w.p.at(-1)].some(a=>[s.p[0],s.p.at(-1)].some(b=>dist(a,b)<Math.min(6,sizes[i]*.16))));
      if(!joins)eligible.add(i);
    });
    const text=new Set(),auto=[];
    for(const start of eligible){
      const ids=new Set([start]);
      for(const i of ids){
        eligible.delete(i);
        for(const j of eligible)if(near(boxes[i],boxes[j])<.85*Math.max(sizes[i],sizes[j]))ids.add(j);
      }
      if(ids.size<2||ids.size>12)continue;
      const paths=[...ids].map(i=>walls[i].p),ink=SketchInk.read(paths);
      if(!ink.text||ink.cost>.017||!/^\d{2}|^\d[.,]/.test(ink.text))continue;
      ids.forEach(i=>text.add(i));auto.push(paths);
    }
    return {walls:walls.filter((s,i)=>!text.has(i)),leaders,groups:[...groups.values(),...auto]};
  }
  return {match,separate};
})();
