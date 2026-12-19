// A single constraint graph per plan, indexed by native rooms. Canvas pan/zoom never rescales the mm model.
const SketchProject=(()=>{
  const G=SketchGeometry,S=SketchSolver;
  const rooms=()=>blueprintState.rooms.filter(r=>r.smart);
  const graph=()=>rooms()[0].smart.graph;
  const scale=()=>blueprintState.pxPerMeter/1000;
  function origin(){
    const a=rooms()[0].vertices[0],p=graph().p[graph().faces[0][0]];
    return {x:a.x-p.x*scale(),y:a.y-p.y*scale()};
  }
  const screen=(p,o)=>({x:o.x+p.x*scale(),y:o.y+p.y*scale()});
  function apply(g,o){
    rooms().forEach((r,i)=>{
      const f=g.faces[i];
      r.smart=i?{index:i}:{index:i,graph:g};
      r.vertices=f.map(v=>screen(g.p[v],o));
      r.diagonals=g.diags.filter(([a,b])=>f.includes(a)&&f.includes(b)).map(([a,b])=>({fromIdx:f.indexOf(a),toIdx:f.indexOf(b)}));
    });
  }
  function install(g){
    let n=0,h=0;
    blueprintState.rooms=g.faces.map((f,i)=>({
      id:'sk_'+Date.now()+'_'+i,name:g.holes[i]?'Колонна '+(++h):'Комната '+(++n),
      items:[],smart:{index:i},lightPattern:'none',lightTone:'warm',lightOffsetCm:30
    }));
    apply(g,{x:0,y:0});
    blueprintState.activeBlueprintId=null;
    selectBlueprintRoom(blueprintState.rooms[g.holes.indexOf(false)].id,false);
    setBlueprintTool('move');
    if(blueprintState.hideDimensions)toggleBlueprintDimensions();
    fitBlueprintRooms();persistBlueprintDraft();
    showToast(g.approximate?'Предварительный план. Нажмите на размер, чтобы ввести замер.':'2D-чертёж готов. Золотые размеры зафиксированы, голубые рассчитаны.');
  }
  function detach(room){
    if(!room?.smart)return;
    const g=structuredClone(graph()),o=origin(),i=room.smart.index;
    delete room.smart;g.faces.splice(i,1);
    if(!g.faces.length)return;
    g.holes=G.holes(g);
    const keep=new Set(g.faces.flat());
    g.diags=g.diags.filter(([a,b])=>g.faces.some(f=>f.includes(a)&&f.includes(b)));
    g.extra=g.extra.filter(([a,b])=>g.faces.some(f=>G.inside(G.mix(g.p[a],g.p[b],.5),G.polygon(g,f))));
    g.extra.flat().forEach(v=>keep.add(v));
    g.locks=g.locks.filter(c=>c.ids.every(v=>keep.has(v)));
    apply(g,o);
  }
  function metrics(room){
    const g=graph(),i=room.smart.index,m=G.metrics(g,g.faces[i]);
    return {area:m.area*(g.holes[i]?-1:1)/1e6,perimeter:m.perimeter/1000};
  }
  function solveEdit(locks,pin=[]){
    const {g,bad}=S.plan(graph(),locks,false,pin);
    if(bad.length||SketchValidator.check(g))return false;
    g.locks=locks;if(pin.length)g.approximate=graph().approximate;apply(g,origin());return true;
  }
  function drag(room,index,x,y){
    const v=graph().faces[room.smart.index][index],o=origin();
    return solveEdit(graph().locks,['x','y'].map(kind=>({kind,ids:[v],value:((kind==='x'?x:y)-o[kind])/scale()})));
  }
  function translate(room,dx,dy){
    for(const r of rooms())if(r!==room)for(const p of [...r.vertices,...r.items]){p.x+=dx;p.y+=dy}
  }
  function edit(c){
    const g=graph(),old=g.locks.find(l=>S.id(l)===S.id(c)),angle=c.kind==='angle';
    const value=+((old?.value??S.measure(g,c))/(angle?1:10)).toFixed(5);
    const popup=document.createElement('dialog');popup.className='ss-edit';
    popup.innerHTML='<form><strong></strong><label>Размер, '+(angle?'°':'см')+'<input inputmode="decimal" required></label><label><input type="checkbox" checked> Зафиксировать</label><p></p><button type="button">Отмена</button> <button class="ss-primary">Применить</button></form>';
    popup.querySelector('strong').textContent=c.label;
    const input=popup.querySelector('input');input.value=value;
    document.body.append(popup);popup.showModal();input.select();
    popup.onclose=()=>popup.remove();popup.querySelector('button').onclick=()=>popup.close();
    popup.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const p=SketchInk.parse(input.value,angle?'°':'см'),fixed=popup.querySelector('[type=checkbox]').checked;
      const locks=g.locks.filter(l=>S.id(l)!==S.id(c));
      if(!p||p.angle!==angle||!solveEdit(locks.concat({...c,value:p.value}))){
        popup.querySelector('p').textContent='Размер не подходит. Проверьте связанные ограничения.';return;
      }
      if(!fixed){graph().locks=locks;graph().approximate=true}
      popup.close();drawBlueprintCanvas();
    };
  }
  function constraints(){
    if(!activeBlueprintRoom().smart)return;
    const g=graph(),dialog=document.createElement('dialog');dialog.className='ss-edit';
    const title=document.createElement('h3');title.textContent='Зафиксированные размеры';dialog.append(title);
    for(const lock of g.locks){
      const row=document.createElement('button');
      row.textContent=lock.label+(lock.value?' · '+(lock.kind==='angle'?lock.value+'°':+(lock.value/10).toFixed(4)+' см'):'')+' — снять';
      row.onclick=()=>{g.approximate=true;g.locks=g.locks.filter(c=>c!==lock);row.remove();drawBlueprintCanvas()};
      dialog.append(row);
    }
    const done=document.createElement('button');done.textContent='Закрыть';done.onclick=()=>dialog.close();
    dialog.append(done);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
  }
  function diagonal(room,a,b){
    const g=graph(),f=g.faces[room.smart.index],ids=[f[a],f[b]];
    const k=G.key(...ids),i=g.diags.findIndex(e=>G.key(...e)===k);
    if(i<0){
      if(G.sides(f).some(e=>G.key(...e)===k))return showToast('Укажите несоседние углы');
      g.diags.push(ids);
    }else{
      if(g.locks.some(c=>c.kind==='diag'&&G.key(...c.ids)===k))return showToast('Сначала снимите фиксацию диагонали');
      g.diags.splice(i,1);
    }
    apply(g,origin());
  }
  function topology(room,i,pos){
    const g=structuredClone(graph()),f=g.faces[room.smart.index],a=f[i],b=f[(i+1)%f.length];
    const o=origin();
    if(pos){
      const t=G.sweep(g,a,b);
      const u=Math.max(.02,Math.min(.98,G.project(pos,room.vertices[i],room.vertices[(i+1)%f.length]).u));
      const v=g.p.push(G.along(g.p[a],g.p[b],t,u))-1;
      for(const face of g.faces){
        const index=G.sides(face).findIndex(e=>G.key(...e)===G.key(a,b));
        if(index!==-1)face.splice(index+1,0,v);
      }
      if(t){
        if(g.locks.some(c=>c.ids.includes(a)&&c.ids.includes(b)))return showToast('Снимите ограничения дуги перед делением');
        delete g.arcs[G.key(a,b)];g.arcs[G.key(a,v)]=t*u;g.arcs[G.key(v,b)]=-t*(1-u);
      }
      for(const c of g.locks){
        if(c.kind==='angle'&&c.ids[1]===a)c.ids=c.ids.map(id=>id===b?v:id);
        if(c.kind==='angle'&&c.ids[1]===b)c.ids=c.ids.map(id=>id===a?v:id);
      }
    }else{
      if(g.locks.some(c=>c.ids.includes(a))||g.faces.filter(face=>face.includes(a)).length>1||g.extra.flat().includes(a))return showToast('Вершина связана с размерами или другой стеной');
      g.diags=g.diags.filter(e=>!e.includes(a));f.splice(i,1);
      delete g.arcs[G.key(a,b)];delete g.arcs[G.key(f.at(i-1),a)];
    }
    const msg=SketchValidator.check(g);if(msg)return showToast(msg);
    apply(g,o);drawBlueprintCanvas();
  }
  return {graph,origin,screen,install,detach,metrics,edit,drag,translate,diagonal,topology,constraints};
})();
const SketchCAD=(()=>{
  const G=SketchGeometry,S=SketchSolver,P=SketchProject;
  function outline(ctx,room){
    const g=P.graph(),f=g.faces[room.smart.index],p=room.vertices;
    G.sides(f).forEach(([a,b],i)=>{
      const t=G.sweep(g,a,b),v=p[(i+1)%p.length];
      if(!t)return ctx.lineTo(v.x,v.y);
      const {c,r,start}=G.circle(p[i],v,t);
      ctx.arc(c.x,c.y,r,start,start+t,t<0);
    });
  }
  function draw(ctx,room,label,obstacle){
    const g=P.graph(),index=room.smart.index,f=g.faces[index],o=P.origin();
    const pt=i=>P.screen(g.p[i],o),visible=blueprintDimensionsAreVisible();
    ctx.save();ctx.lineWidth=1;ctx.strokeStyle='#7dbac8';ctx.fillStyle='#7dbac8';
    const line=(a,b)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();obstacle(a,b,1)};
    const arrow=(p,x,y)=>{
      ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+x*7-y*2,p.y+y*7+x*2);
      ctx.lineTo(p.x+x*7+y*2,p.y+y*7-x*2);ctx.fill();
    };
    for(const c of S.targets(g)){
      if(c.kind==='angle')continue;
      const [a,b,d]=c.ids,A=pt(a),B=pt(b),t=G.sweep(g,a,b);
      const angle=c.kind==='angle',diag=c.kind==='diag';
      const extra=g.extra.some(e=>G.key(...e)===G.key(a,b));
      if(angle){
        const i=f.indexOf(b);
        if(i<0||f.at(i-1)!==a||f[(i+1)%f.length]!==d)continue;
      }else if(extra?index!==0:g.faces.findIndex(face=>diag?face.includes(a)&&face.includes(b):G.sides(face).some(e=>G.key(...e)===G.key(a,b)))!==index)continue;
      if(extra&&!angle&&c.kind==='length'){
        ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#c4e3ef';
        const pts=G.sample(g,a,b).map(p=>P.screen(p,o));pts.push(B);
        pts.slice(1).forEach((p,i)=>line(pts[i],p));ctx.restore();
      }
      if(!visible)continue;
      const mid=G.along(A,B,t,.5);
      let anchor=mid,x=mid.x,y=mid.y;
      if(angle){
        const theta=G.dir(B,pt(d))-G.sweep(g,b,d)/2+S.measure(g,c)*G.rad/2;
        x=B.x+Math.cos(theta)*39;y=B.y+Math.sin(theta)*39;anchor=B;
      }else if(c.kind==='radius')y+=26;
      else if(diag)obstacle(A,B);
      else{
        const len=G.dist(A,B)||1,ux=(B.x-A.x)/len,uy=(B.y-A.y)/len;
        const offset=p=>({x:p.x+uy*24,y:p.y-ux*24});
        const u=offset(A),v=offset(B);
        line(A,u);line(B,v);line(u,v);arrow(u,ux,uy);arrow(v,-ux,-uy);
        anchor=G.mix(u,v,.5);x=anchor.x;y=anchor.y;
        if(t){
          const pts=G.sample(g,a,b).map(p=>P.screen(p,o));pts.push(B);
          pts.slice(1).forEach((p,i)=>obstacle(pts[i],p));
        }
      }
      const fixed=g.locks.some(l=>S.id(l)===S.id(c)),color=fixed?'#ffd17e':'#8adbfa';
      const prefix=diag?'D ':c.kind==='radius'?'R ':t&&!angle?'⌒ ':'';
      label((g.approximate&&!fixed?'≈ ':'')+prefix+(+(S.measure(g,c)/10).toFixed(3))+' см',x,y,{
        anchor,color,border:fixed?'#987a4a':'#41687b',priority:angle?2:0,
        onPlace:box=>blueprintState.smartBounds.push({...box,c,room})
      });
    }
    ctx.restore();
  }
  return {draw,outline};
})();
