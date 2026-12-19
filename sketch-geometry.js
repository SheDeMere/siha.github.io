// Coordinates are canvas units until calibration, then millimetres. Positive winding is clockwise.
const SketchGeometry = (() => {
  const tau = 2*Math.PI, rad = Math.PI/180;
  const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const cross=(a,b)=>a.x*b.y-a.y*b.x, dot=(a,b)=>a.x*b.x+a.y*b.y;
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  const dir=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const key=(a,b)=>a<b?a+':'+b:b+':'+a;
  const sweep=(g,a,b)=>(a<b?1:-1)*(g.arcs[key(a,b)]||0);
  function circle(a,b,t){
    const m=mix(a,b,.5), k=.5/Math.tan(t/2);
    const c={x:m.x-(b.y-a.y)*k,y:m.y+(b.x-a.x)*k};
    return {c,r:dist(a,c),start:dir(c,a)};
  }
  function along(a,b,t,u){
    if(!t)return mix(a,b,u);
    const {c,r,start}=circle(a,b,t);
    return {x:c.x+r*Math.cos(start+t*u),y:c.y+r*Math.sin(start+t*u)};
  }
  function project(p,a,b){
    const d=sub(b,a),u=Math.max(0,Math.min(1,dot(sub(p,a),d)/(dot(d,d)||1)));
    return {...mix(a,b,u),u};
  }
  function intersect(a,b,c,d){
    const x=sub(b,a),y=sub(d,c),det=cross(x,y);
    if(Math.abs(det)<1e-8)return;
    const t=cross(sub(c,a),y)/det,u=cross(sub(c,a),x)/det;
    if(t>=0&&t<=1&&u>=0&&u<=1)return {...mix(a,b,t),t,u};
  }
  function metrics(g,f){
    let area=0,perimeter=0;
    f.forEach((i,k)=>{
      const j=f[(k+1)%f.length],a=g.p[i],b=g.p[j],t=sweep(g,i,j);
      area+=cross(a,b)/2;
      if(t){
        const {r}=circle(a,b,t);
        area+=r*r*(t-Math.sin(t))/2;
        perimeter+=r*Math.abs(t);
      }else perimeter+=dist(a,b);
    });
    return {area,perimeter};
  }
  function inside(p,poly){
    let hit=false;
    poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length];
      if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit;
    });
    return hit;
  }
  function sides(f){return f.map((a,i)=>[a,f[(i+1)%f.length]])}
  function edges(g){
    return [...new Map([...g.faces.flatMap(sides),...g.extra].map(e=>[key(...e),e])).values()];
  }
  function sample(g,a,b){
    const t=sweep(g,a,b),n=Math.max(1,Math.ceil(Math.abs(t)/.08));
    return Array.from({length:n},(_,i)=>along(g.p[a],g.p[b],t,i/n));
  }
  const polygon=(g,f)=>sides(f).flatMap(e=>sample(g,...e));
  function holes(g){
    const polys=g.faces.map(f=>polygon(g,f));
    return g.faces.map((f,i)=>polys.filter((poly,j)=>j!==i&&!g.faces[j].some(v=>f.includes(v))&&inside(g.p[f[0]],poly)).length%2===1);
  }
  return {tau,rad,sub,dist,cross,dot,mix,dir,wrap,key,sweep,circle,along,project,intersect,metrics,inside,sides,edges,sample,polygon,holes};
})();

const SketchStrokes=(()=>{
  const {dist,sub,dot,cross,dir,wrap,key,project,intersect,metrics,inside,polygon,holes,tau,circle}=SketchGeometry;
  function simplify(p,eps){
    const stack=[[0,p.length-1]],keep=new Set([0,p.length-1]);
    while(stack.length){
      const [a,b]=stack.pop();
      let best=eps,j;
      for(let i=a+1;i<b;i++){
        const d=dist(p[i],project(p[i],p[a],p[b]));
        if(d>best){best=d;j=i}
      }
      if(j!==undefined){keep.add(j);stack.push([a,j],[j,b])}
    }
    return [...keep].sort((a,b)=>a-b);
  }
  // Fit only smooth runs. A sharp turn between straight spans must survive.
  // Uniform sampling prevents slow corners and bursts of pen events dominating PCA.
  function filter(raw,eps){
    const p=[raw[0]];
    for(let i=1;i<raw.length;i++){
      const a=p.at(-1),b=raw[i],c=raw[i+1];
      if(c&&dist(a,c)<eps*2&&dist(a,b)>eps*4)continue;
      if(dist(a,b)>eps*.18)p.push(b);
    }
    const length=[0];
    for(let i=1;i<p.length;i++)length.push(length.at(-1)+dist(p[i-1],p[i]));
    const count=Math.max(2,Math.min(1800,Math.ceil(length.at(-1)/(eps*1.35))));
    let j=1;
    const samples=Array.from({length:count+1},(_,i)=>{
      const s=length.at(-1)*i/count;
      while(j<p.length-1&&length[j]<s)j++;
      return SketchGeometry.mix(p[j-1],p[j]||p[0],(s-length[j-1])/(length[j]-length[j-1]||1));
    });
    let noise=0;
    const smooth=samples.map((v,i)=>{
      const r=Math.min(i,count-i,3);
      let x=0,y=0;
      for(let k=i-r;k<=i+r;k++){x+=samples[k].x;y+=samples[k].y}
      const q={x:x/(2*r+1),y:y/(2*r+1)};
      noise+=Math.min(dist(q,v),eps*2);return q;
    });
    const xs=p.map(v=>v.x),ys=p.map(v=>v.y);
    const size=Math.hypot(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
    return {p:smooth,threshold:Math.max(eps*1.6,Math.min(size*.014,eps*4),Math.min(noise/count*3.2,eps*4.4))};
  }
  function tls(points){
    let x=0,y=0,xx=0,xy=0,yy=0;
    for(const v of points){x+=v.x;y+=v.y}
    const m={x:x/points.length,y:y/points.length};
    for(const v of points){const d=sub(v,m);xx+=d.x*d.x;xy+=d.x*d.y;yy+=d.y*d.y}
    const angle=Math.atan2(2*xy,xx-yy)/2,u={x:Math.cos(angle),y:Math.sin(angle)};
    const residual=points.map(v=>Math.abs(cross(u,sub(v,m))));
    return {m,angle,rms:Math.sqrt(residual.reduce((s,d)=>s+d*d,0)/points.length),peak:Math.max(...residual)};
  }
  function align(g,lines,tol){
    // Join fragments across stroke boundaries only at unbranched vertices.
    const pinned=new Set(g.diags.flat());
    for(let i=0;i<g.p.length;i++){
      const pair=lines.filter(l=>l.a===i||l.b===i);
      if(pair.length!==2||pinned.has(i)||pair.some(l=>l.t))continue;
      const [a,b]=pair.map(l=>l.a===i?l.b:l.a),v=g.p[i],p=g.p[a],q=g.p[b];
      if(a===b||dot(sub(p,v),sub(q,v))>=0)continue;
      if(dist(v,project(v,p,q))>Math.max(tol*.6,dist(p,q)*.023)||Math.abs(wrap(dir(p,v)-dir(v,q)))>.23)continue;
      lines.splice(lines.indexOf(pair[1]),1);
      Object.assign(pair[0],{a,b,model:tls([p,v,q])});
    }
    const ids=[...new Set(lines.flatMap(l=>[l.a,l.b]))].sort((a,b)=>a-b);
    g.p=ids.map(i=>g.p[i]);g.diags=g.diags.map(e=>e.map(i=>ids.indexOf(i)));
    const stations=g.p.map(()=>[]);
    for(const l of lines){
      l.a=ids.indexOf(l.a);l.b=ids.indexOf(l.b);l.cuts=[[0,l.a],[1,l.b]];
      if(l.t)continue;
      const a=g.p[l.a],b=g.p[l.b],model=l.model||tls([a,b]);
      const len=dist(a,b),angle=model.angle;
      const limit=Math.min(9,4.7+100*model.rms/len+tol*2/len)*Math.PI/180;
      const snap=[-90,-60,-45,-30,0,30,45,60,90].map(v=>v*Math.PI/180)
        .sort((a,b)=>Math.abs(a-angle)-Math.abs(b-angle))[0];
      // A clean deliberate slope receives a narrower snap window.
      const window=l.precise?.00001:model.rms<tol*.035&&len>tol*8?Math.PI/72:limit;
      l.theta=Math.abs(snap-angle)<=window?snap:angle;
      l.m=model.m;
      stations[l.a].push(l);stations[l.b].push(l);
    }
    const fixedArcs=new Set(lines.filter(l=>l.t).flatMap(l=>[l.a,l.b]));
    const straight=lines.filter(l=>!l.t);
    for(const [i,l] of straight.entries()){
      for(const ref of straight.slice(0,i)){
        const diff=.5*Math.atan2(Math.sin(2*(l.theta-ref.theta)),Math.cos(2*(l.theta-ref.theta)));
        const turn=Math.round(diff/(Math.PI/2))*Math.PI/2;
        if(!l.precise&&Math.abs(diff-turn)<.048){l.theta=ref.theta+turn;break}
      }
      l.u={x:Math.cos(l.theta),y:Math.sin(l.theta)};
    }
    stations.forEach((ls,i)=>{
      if(!ls.length||fixedArcs.has(i))return;
      const v=g.p[i],a=ls[0],b=ls[1];
      if(ls.length>2)return;
      const det=b?cross(a.u,b.u):0;
      const t=Math.abs(det)>.12?cross(sub(b.m,a.m),b.u)/det:dot(sub(v,a.m),a.u);
      const q={x:a.m.x+a.u.x*t,y:a.m.y+a.u.y*t};
      if(dist(q,v)<Math.max(tol*2,dist(g.p[a.a],g.p[a.b])*.1))g.p[i]=q;
    });
  }
  function fit(p,eps){
    if(p.length<7)return 0;
    const a=p[0],b=p.at(-1),m=p[Math.floor(p.length/2)];
    const t=2*wrap(dir(m,b)-dir(a,m));
    if(!Number.isFinite(t)||Math.abs(t)<.82||Math.abs(t)>3.6||dist(a,b)<eps*5)return 0;
    const {r,c}=circle(a,b,t);
    if(!isFinite(r)||r*(1-Math.cos(t/2))<eps*1.6)return 0;
    const line=tls(p);let variance=0,last=dir(c,a),sum=0;
    for(const v of p){
      const d=wrap(dir(c,v)-last);
      if(Math.abs(dist(v,c)-r)>Math.min(eps*1.4,r*.055)||Math.abs(d)>.56||d*t<0&&Math.abs(d)*r>eps*2)return 0;
      variance+=(dist(v,c)-r)**2;sum+=d;last=dir(c,v);
    }
    return Math.abs(sum-t)<.01&&Math.sqrt(variance/p.length)<line.rms*.32?t:0;
  }
  function spans(s){
    let p=s.p;const eps=s.eps||2.4;
    if(p.length<2)return [];
    if(['line','diag','wall'].includes(s.tool))return [[p[0],p.at(-1),0]];
    // A closed circular column needs at least three distinct graph nodes.
    if(p.length>=25&&dist(p[0],p.at(-1))<eps*3){
      const parts=Array.from({length:4},(_,i)=>p.slice(Math.round(i*(p.length-1)/4),Math.round((i+1)*(p.length-1)/4)+1));
      const arcs=parts.map(part=>[part[0],part.at(-1),fit(part,eps)]);
      if(arcs.every(e=>Math.abs(e[2])>.5))return arcs;
    }
    const dense=p.length>=12&&p.every((v,i)=>!i||dist(v,p[i-1])<eps*20);
    const filtered=dense?filter(p,eps):{p,threshold:eps};
    p=filtered.p;
    const threshold=filtered.threshold;
    const indices=new Set(simplify(p,threshold)),out=[];
    // Keep the exact tangent point when a sampled curve ends in a long straight stroke.
    for(let i=1;i<p.length;i++){
      const gap=dist(p[i],p[i-1]);
      if(gap>eps*10&&i>3&&gap>5*dist(p[i-1],p[i-2]))indices.add(i-1);
      if(gap>eps*10&&i+3<p.length&&gap>5*dist(p[i],p[i+1]))indices.add(i);
    }
    const idx=[...indices].sort((a,b)=>a-b);
    for(let i=0;i<idx.length-1;){
      let j=Math.min(i+32,idx.length-1),t=0,model;
      for(;j>i;j--){
        const run=p.slice(idx[i],idx[j]+1),length=dist(run[0],run.at(-1));
        model=tls(run);
        if(j===i+1)break;
        const band=Math.max(threshold,length*.028);
        if(dense&&length>threshold*3&&model.peak<band*1.35&&model.rms<band*.68)break;
        t=fit(run,eps);
        if(t)break;
      }
      out.push([p[idx[i]],p[idx[j]],t,model]);i=j;
    }
    // A tiny connector between long runs is often a rounded pen turn.
    if(dense)for(let i=out.length-2;i>0;i--){
      const prev=out[i-1],run=out[i],next=out[i+1];
      if(prev[2]||run[2]||next[2]||dist(run[0],run[1])>Math.max(threshold*1.6,eps*10))continue;
      if(Math.min(dist(prev[0],prev[1]),dist(next[0],next[1]))<threshold*4)continue;
      if(Math.abs(Math.sin(prev[3].angle-next[3].angle))<.55)continue;
      next[0]=prev[1];out.splice(i,1);
    }
    return out;
  }
  function recognize(strokes,tol=9){
    const g={p:[],faces:[],extra:[],diags:[],arcs:{},locks:[]};
    const node=(v,r=tol)=>{
      let id=-1;
      g.p.forEach((p,i)=>{const d=dist(p,v);if(d<=r){id=i;r=d}});
      if(id<0)id=g.p.push({x:v.x,y:v.y})-1;
      return id;
    };
    const lines=[],diags=[];
    for(const s of strokes){
      const runs=spans(s);
      runs.forEach(([p,q,t,model],i)=>{
        if(dist(p,q)<.2)return;
        if(s.tool==='diag'){diags.push([p,q]);return}
        const r=Math.min(tol*1.65,dist(p,q)*.36);
        const a=node(p,i?.01:r),b=node(q,i===runs.length-1?r:.01);
        if(a!==b)lines.push({a,b,t,model,precise:s.p.length>2&&s.p.length<12&&!s.eps,single:runs.length===1,tool:s.tool,cuts:[[0,a],[1,b]]});
      });
    }
    const fail=msg=>{throw Error(msg)};
    if(lines.length>550)fail('Слишком много штрихов. Разбейте план на части.');
    // A pencil chord joining two existing non-neighbouring corners is a possible diagonal.
    for(const l of [...lines]){
      if(l.tool!=='pencil'||l.t||!l.single)continue;
      const rest=lines.filter(x=>x!==l),adj=i=>rest.filter(x=>x.a===i||x.b===i);
      if(adj(l.a).length<2||adj(l.b).length<2)continue;
      const seen=new Set([l.a]);
      for(const v of seen)for(const e of adj(v))seen.add(e.a===v?e.b:e.a);
      if(seen.has(l.b)){lines.splice(lines.indexOf(l),1);g.diags.push([l.a,l.b])}
    }
    for(const [p,q] of diags){
      const nearest=v=>g.p.reduce((best,w,i)=>dist(v,w)<dist(v,g.p[best])?i:best,0);
      if(!g.p.length||[p,q].some(v=>dist(v,g.p[nearest(v)])>tol*2))fail('Доведите диагональ до вершин.');
      g.diags.push([nearest(p),nearest(q)]);
    }
    align(g,lines,tol);
    const param=(l,v)=>{
      const a=g.p[l.a],b=g.p[l.b];
      if(!l.t)return project(v,a,b).u;
      const {c,start}=circle(a,b,l.t);
      const u=((Math.sign(l.t)*(dir(c,v)-start)+tau)%tau)/Math.abs(l.t);
      return u<=1?u:dist(v,a)<dist(v,b)?0:1;
    };
    for(const l of lines){
      const a=g.p[l.a],b=g.p[l.b];
      g.p.forEach((v,i)=>{
        if(i===l.a||i===l.b)return;
        const u=param(l,v),q={...SketchGeometry.along(a,b,l.t,u),u};
        const loose=lines.filter(e=>e.a===i||e.b===i).length===1;
        if(q.u>0&&q.u<1&&dist(v,q)<(loose?tol:.001)){
          v.x=q.x;v.y=q.y;l.cuts.push([q.u,i]);
        }
      });
    }
    for(let i=0;i<lines.length;i++)for(const r of lines.slice(i+1)){
      const l=lines[i];
      if(l.t||r.t){
        const arc=l.t?l:r,other=l.t?r:l;
        const {c,r:radius}=circle(g.p[arc.a],g.p[arc.b],arc.t);
        const a=g.p[other.a],b=g.p[other.b];
        let hits=[];
        if(other.t){
          const {c:d,r:rr}=circle(a,b,other.t),len=dist(c,d);
          if(len<1e-8||len>radius+rr||len<Math.abs(radius-rr))continue;
          const x=(radius**2-rr**2+len**2)/(2*len),h=Math.sqrt(Math.max(0,radius**2-x**2)),m=SketchGeometry.mix(c,d,x/len);
          hits=[1,-1].map(s=>({x:m.x-s*h*(d.y-c.y)/len,y:m.y+s*h*(d.x-c.x)/len}));
        }else{
          const d=sub(b,a),v=sub(a,c),m=dot(d,d),n=dot(d,v),det=n*n-m*(dot(v,v)-radius**2);
          if(det<0)continue;
          hits=[1,-1].map(s=>(-n+s*Math.sqrt(det))/m).filter(u=>u>=0&&u<=1).map(u=>SketchGeometry.mix(a,b,u));
        }
        for(const h of hits){
          const t=param(l,h),u=param(r,h);
          if(dist(h,SketchGeometry.along(g.p[l.a],g.p[l.b],l.t,t))>.001||dist(h,SketchGeometry.along(g.p[r.a],g.p[r.b],r.t,u))>.001)continue;
          const id=node(h,.001);l.cuts.push([t,id]);r.cuts.push([u,id]);
        }
        continue;
      }
      if([l.a,l.b].some(v=>v===r.a||v===r.b))continue;
      const h=intersect(g.p[l.a],g.p[l.b],g.p[r.a],g.p[r.b]);
      if(h){const id=node(h,.001);l.cuts.push([h.t,id]);r.cuts.push([h.u,id])}
    }
    const adj=g.p.map(()=>new Set()),links=new Map();
    for(const {cuts,t} of lines){
      cuts.sort((a,b)=>a[0]-b[0]);
      for(let i=1;i<cuts.length;i++){
        const a=cuts[i-1][1],b=cuts[i][1];
        if(a===b)continue;
        adj[a].add(b);adj[b].add(a);links.set(key(a,b),[a,b]);
        if(t)g.arcs[key(a,b)]=(a<b?t:-t)*(cuts[i][0]-cuts[i-1][0]);
      }
    }
    // Remove bridges from face walks, retain them as measured partitions.
    const tin=[],low=[];let clock=0;
    function visit(v,parent){
      low[v]=tin[v]=++clock;
      for(const u of adj[v]){
        if(u===parent)continue;
        if(tin[u])low[v]=Math.min(low[v],tin[u]);
        else{
          visit(u,v);low[v]=Math.min(low[v],low[u]);
          if(low[u]>tin[v])g.extra.push([v,u]);
        }
      }
    }
    adj.forEach((_,i)=>{if(!tin[i])visit(i,-1)});
    for(const [a,b] of g.extra){adj[a].delete(b);adj[b].delete(a)}
    const order=adj.map((set,i)=>{
      const angle=j=>dir(g.p[i],g.p[j])-SketchGeometry.sweep(g,i,j)/2;
      return [...set].sort((a,b)=>wrap(angle(a))-wrap(angle(b)));
    });
    const used=new Set();
    order.forEach((ns,i)=>ns.forEach(j=>{
      let a=i,b=j;const f=[];
      while(!used.has(a+'>'+b)){
        used.add(a+'>'+b);f.push(a);
        const n=order[b];[a,b]=[b,n[(n.indexOf(a)+n.length-1)%n.length]];
      }
      if(f.length>=3&&metrics(g,f).area>0)g.faces.push(f);
    }));
    if(!g.faces.length)fail('Контур не замкнут. Соедините концы стен и повторите.');
    g.holes=holes(g);
    if(g.extra.some(([a,b])=>!g.faces.some(f=>inside(SketchGeometry.mix(g.p[a],g.p[b],.5),polygon(g,f)))))fail('Есть незамкнутые стены снаружи плана. Проверьте стыки.');
    if(g.diags.some(([a,b])=>a===b||links.has(key(a,b))||!g.faces.some(f=>f.includes(a)&&f.includes(b))))fail('Концы диагонали должны быть в разных углах одной комнаты.');
    return g;
  }
  return {recognize,spans};
})();

const SketchValidator=(()=>{
  const {edges,sample,dist,intersect,metrics,holes,project}=SketchGeometry;
  function check(g){
    if(g.p.some(v=>!isFinite(v.x)||!isFinite(v.y)))return 'Проверьте значения размеров.';
    if(g.faces.some(f=>new Set(f).size!==f.length||metrics(g,f).area<=0))return 'Контур вывернут или схлопнулся.';
    const seg=[];
    for(const [a,b] of edges(g)){
      if(dist(g.p[a],g.p[b])<.001)return 'Две вершины совпадают.';
      const p=[...sample(g,a,b),g.p[b]];
      for(let i=1;i<p.length;i++)seg.push([p[i-1],p[i]]);
    }
    for(let i=0;i<seg.length;i++)for(let j=i+1;j<seg.length;j++){
      const [a,b]=seg[i],[c,d]=seg[j],h=intersect(a,b,c,d);
      if(h&&[h.t,h.u].some(t=>t>1e-6&&t<1-1e-6))return 'Стены пересекаются. Проверьте узлы и размеры.';
      if(!h&&[a,b].some(v=>{const q=project(v,c,d);return q.u>1e-6&&q.u<1-1e-6&&dist(v,q)<1e-6}))return 'Участки стен наложились.';
    }
    if(holes(g).some((h,i)=>h!==g.holes[i]))return 'Изменилось положение колонны относительно комнаты.';
    return '';
  }
  return {check};
})();

const SketchSolver=(()=>{
  const {dist,dir,wrap,key,sweep,circle,tau,rad,edges,sides}=SketchGeometry;
  function measure(g,{kind,ids,value}){
    const [i,j,k,l]=ids,a=g.p[i],b=g.p[j],c=g.p[k],d=g.p[l],t=sweep(g,i,j);
    switch(kind){
      case 'angle':return (Math.PI+dir(a,b)+t/2-dir(b,c)+sweep(g,j,k)/2+tau)%tau/rad;
      case 'parallel':case 'perp':return dir(a,b)-dir(c,d);
      case 'radius':return circle(a,b,t).r;
      case 'length':if(t)return circle(a,b,t).r*Math.abs(t);break;
      case 'x':case 'y':return a[kind];
    }
    return dist(a,b);
  }
  function targets(g){
    const list=[],add=(kind,ids,label)=>list.push({kind,ids,label});
    const v=name;
    for(const e of edges(g)){
      const name=e.map(v).join('–');
      add('length',e,(sweep(g,...e)?'Дуга ':g.extra.includes(e)?'Перегородка ':'Стена ')+name);
      if(sweep(g,...e))add('radius',e,'Радиус '+name);
    }
    for(const e of g.diags)add('diag',e,'Диагональ '+e.map(v).join('–'));
    g.faces.forEach((f,j)=>f.forEach((i,k)=>add('angle',[f.at(k-1),i,f[(k+1)%f.length]],'Угол '+v(i)+' · '+(j+1))));
    return list;
  }
  function id(c){
    return c.kind+'_'+(c.ids.length===2?key(...c.ids):c.ids.join(':'));
  }
  function residual(g,c){
    const v=measure(g,c);
    if(c.kind==='parallel'||c.kind==='perp')return 500*wrap(2*v-(c.kind==='perp'?Math.PI:0));
    if(c.kind==='angle')return 1000*wrap((v-c.value)*rad);
    return v-c.value;
  }
  // Jacobian rows are sparse. Arc sweeps are independent variables scaled by 1000 mm/rad.
  function solve(source,locks,calibrate=false,maxIter=85){
    const g=structuredClone(source),arcs=Object.keys(g.arcs),n=g.p.length*2+arcs.length;
    const ratios=locks.filter(c=>['length','diag','radius','distance'].includes(c.kind)).map(c=>c.value/measure(g,c)).sort((a,b)=>a-b);
    const scale=calibrate&&ratios.length?ratios[ratios.length>>1]:1;
    const x=g.p.flatMap(p=>[p.x*scale,p.y*scale]).concat(arcs.map(k=>g.arcs[k]*1000));
    function set(i,v){
      if(i<2*g.p.length)g.p[i>>1][i%2?'y':'x']=v;
      else g.arcs[arcs[i-2*g.p.length]]=v/1000;
    }
    x.forEach((v,i)=>set(i,v));
    const cols=locks.map(c=>{
      const s=new Set(c.ids.flatMap(i=>[i*2,i*2+1]));
      for(let i=1;i<c.ids.length;i++){
        const j=arcs.indexOf(key(c.ids[i-1],c.ids[i]));
        if(j>=0)s.add(2*g.p.length+j);
      }
      return [...s];
    });
    function jacobian(r){
      return locks.map((c,j)=>cols[j].map(i=>{
        const h=.0001;
        set(i,x[i]+h);const hi=residual(g,c);
        set(i,x[i]-h);const lo=residual(g,c);set(i,x[i]);
        return [i,(hi-lo)/(2*h)];
      }));
    }
    const error=()=>locks.map(c=>residual(g,c)),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
    let r=error(),mu=.001;
    for(let step=0;step<maxIter&&r.some(v=>Math.abs(v)>1e-8);step++){
      const rows=jacobian(r);
      const zero=()=>new Float64Array(n);
      const jt=y=>{
        const out=zero();rows.forEach((row,i)=>{for(const [k,v] of row)out[k]+=v*y[i]});return out;
      };
      // Conjugate gradients on damped normal equations.
      let b=jt(r),p=b.slice(),d=zero(),rr=dot(b,b);
      for(let k=0;k<Math.min(n*2,220)&&rr>1e-16;k++){
        const q=jt(rows.map(row=>row.reduce((s,[i,v])=>s+v*p[i],0)));
        for(let i=0;i<n;i++)q[i]+=mu*p[i];
        const alpha=rr/dot(p,q);
        for(let i=0;i<n;i++){d[i]-=alpha*p[i];b[i]-=alpha*q[i]}
        const next=dot(b,b);
        for(let i=0;i<n;i++)p[i]=b[i]+next/rr*p[i];
        rr=next;
      }
      const y=x.map((v,i)=>{
        const w=v+d[i];
        return i<2*g.p.length?w:Math.sign(v)*Math.max(.1,Math.min(6200,Math.sign(v)*w));
      });
      y.forEach((v,i)=>set(i,v));const test=error();
      if(dot(test,test)<dot(r,r)){
        y.forEach((v,i)=>x[i]=v);r=test;mu=Math.max(1e-10,mu*.25);
      }else{
        x.forEach((v,i)=>set(i,v));mu*=10;if(mu>1e8)break;
      }
    }
    const bad=locks.filter((c,i)=>!isFinite(r[i])||Math.abs(r[i])>.001);
    const basis=new Map();
    if(!locks.some(c=>c.kind==="x"))for(const row of jacobian(r)){
      const a=new Float64Array(n);
      for(const [i,v] of row)a[i]=v;
      for(const [i,b] of basis){
        const f=a[i];if(f)for(let k=0;k<n;k++)a[k]-=f*b[k];
      }
      let pivot=0;
      for(let i=1;i<n;i++)if(Math.abs(a[i])>Math.abs(a[pivot]))pivot=i;
      const v=a[pivot];
      if(Math.abs(v)>1e-6)basis.set(pivot,a.map(t=>t/v));
    }
    return {g,bad,missing:Math.max(0,n-3-basis.size)};
  }
  function name(i){
    return (i>=26?name(Math.floor(i/26)-1):'')+String.fromCharCode(65+i%26);
  }
  // Directions inferred from the cleaned plan are soft assumptions, never user locks.
  function infer(g){
    const groups=[],relations=[];
    for(const e of edges(g)){
      if(sweep(g,...e))continue;
      const theta=dir(...e.map(i=>g.p[i]));
      const ref=groups.find(a=>Math.abs(Math.sin(2*(theta-a.theta)))<1e-6);
      if(!ref){groups.push({theta,e});continue}
      const kind=Math.abs(Math.cos(theta-ref.theta))<.5?'perp':'parallel';
      relations.push({kind,ids:[...ref.e,...e],value:0});
    }
    return relations;
  }
  function plan(source,locks,calibrate=true,pins=[]){
    const manual=locks.concat(pins);
    const hasLength=rows=>rows.some(c=>['length','distance','radius','diag'].includes(c.kind));
    const base=structuredClone(source);
    if(calibrate&&!hasLength(locks))for(const p of base.p){p.x*=10;p.y*=10}
    const auto=infer(source);
    const fitScale=calibrate||(!pins.length&&!hasLength(source.locks)&&hasLength(locks));
    const run=soft=>solve(base,manual.concat(soft),fitScale,pins.length?15:80);
    let result=run(auto);
    if(result.bad.length&&auto.length){
      const strict=run([]);
      if(!strict.bad.length&&auto.length<=30&&!pins.length){
        let keep=[];
        result=strict;
        for(const row of auto){
          const trial=run([...keep,row]);
          if(!trial.bad.length){result=trial;keep.push(row)}
        }
      }else result=strict;
    }
    result.g.approximate=result.missing>0||!hasLength(locks);
    return result;
  }
  return {measure,targets,id,solve,plan,name};
})();
