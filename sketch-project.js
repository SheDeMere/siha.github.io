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
  function rotateCoordinates(cos,sin){
    for(const p of graph().p){
      const {x,y}=p;
      p.x=x*cos-y*sin;p.y=x*sin+y*cos;
    }
  }
  return {graph,origin,screen,install,detach,metrics,edit,drag,translate,diagonal,topology,constraints,rotateCoordinates};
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
    const contour=WallCurve.contour(room).points,winding=blueprintWallWinding(contour);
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
      let anchor=mid,x=mid.x,y=mid.y,outward;
      if(angle){
        const theta=G.dir(B,pt(d))-G.sweep(g,b,d)/2+S.measure(g,c)*G.rad/2;
        x=B.x+Math.cos(theta)*39;y=B.y+Math.sin(theta)*39;anchor=B;
      }else if(c.kind==='radius')y+=26;
      else if(diag)obstacle(A,B);
      else{
        const len=G.dist(A,B)||1,ux=(B.x-A.x)/len,uy=(B.y-A.y)/len;
        const direction=extra?1:winding*(f[(f.indexOf(a)+1)%f.length]===b?1:-1);
        const nx=uy*direction,ny=-ux*direction;
        if(!extra)outward={nx,ny,wall:mid,contour};
        const offset=p=>({x:p.x+nx*24,y:p.y+ny*24});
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
        anchor,color,outward,border:fixed?'#987a4a':'#41687b',priority:angle?2:0,
        onPlace:box=>blueprintState.smartBounds.push({...box,c,room})
      });
    }
    ctx.restore();
  }
  return {draw,outline};
})();

// Circular walls use the same signed sweep convention as Smart Sketch.
const WallCurve=(()=>{
  const G=SketchGeometry;
  const ends=(room,i)=>[room.vertices[i],room.vertices[(i+1)%room.vertices.length]];
  function edge(room,i){
    const g=SketchProject.graph(),f=g.faces[room.smart.index];
    return [f[i],f[(i+1)%f.length]];
  }
  function sweep(room,i){
    return room.smart?G.sweep(SketchProject.graph(),...edge(room,i)):room.vertices[i].arcSweep||0;
  }
  function data(room,i){
    const [a,b]=ends(room,i),t=sweep(room,i),len=G.dist(a,b),mid=G.mix(a,b,.5);
    const sign=Math.sign(room.vertices.reduce((s,p,j)=>s+G.cross(p,ends(room,j)[1]),0))||1;
    const cm=100/blueprintState.pxPerMeter;
    return {room,i,a,b,mid,t,len,sign,cm,handle:G.along(a,b,t,.5),
      nx:sign*(b.y-a.y)/len,ny:sign*(a.x-b.x)/len,
      rise:sign*len*cm*Math.tan(t/4)/2};
  }
  function length(room,i){
    const [a,b]=ends(room,i),t=sweep(room,i);
    return t?G.circle(a,b,t).r*Math.abs(t):G.dist(a,b);
  }
  function contour(room){
    const points=[],indices=[];
    room.vertices.forEach((a,i)=>{
      const b=ends(room,i)[1],t=sweep(room,i);
      indices.push(points.length);
      points.push(a);
      if(!t)return;
      const radius=G.circle(a,b,t).r/blueprintState.pxPerMeter;
      const n=Math.min(128,Math.ceil(Math.abs(t)/Math.min(.06,Math.sqrt(.008/radius))));
      for(let j=1;j<n;j++)points.push(G.along(a,b,t,j/n));
    });
    return {points,indices};
  }
  function outline(ctx,room){
    room.vertices.forEach((a,i)=>{
      const b=ends(room,i)[1],t=sweep(room,i);
      if(!t)return ctx.lineTo(b.x,b.y);
      const {c,r,start}=G.circle(a,b,t);ctx.arc(c.x,c.y,r,start,start+t,t<0);
    });
  }
  function write(room,i,t){
    if(room.smart){
      const [a,b]=edge(room,i),arcs=SketchProject.graph().arcs,k=G.key(a,b);
      if(t)arcs[k]=a<b?t:-t;else delete arcs[k];
    }else if(t)room.vertices[i].arcSweep=t;
    else delete room.vertices[i].arcSweep;
  }
  function apply(d,value){
    const {room,i,cm,len,sign}=d;
    if(!Number.isFinite(value)||Math.abs(value)>len*cm/2+1e-7)return 'Максимальный прогиб — '+(Math.floor(len*cm*50)/100)+' см.';
    const t=sign*4*Math.atan(2*value/(len*cm));
    const previous=sweep(room,i);
    if(Math.abs(t-previous)<1e-10)return '';
    const affected=[[room,i]];
    if(room.smart){
      const g=SketchProject.graph(),[a,b]=edge(room,i);
      if(g.locks.some(c=>c.ids.includes(a)&&c.ids.includes(b)))return 'Сначала снимите фиксацию этой стены.';
      for(const other of blueprintState.rooms){
        if(!other.smart||other===room)continue;
        const j=other.vertices.findIndex((_,k)=>G.key(...edge(other,k))===G.key(a,b));
        if(j>=0)affected.push([other,j]);
      }
    }
    if(t&&affected.some(([r,j])=>r.items.some(it=>['window','door'].includes(it.type)&&it.wallIdx===j)))return 'Сначала переместите окно или дверь на прямую стену.';
    write(room,i,t);
    let error='';
    if(room.smart)error=SketchValidator.check(SketchProject.graph());
    else{
      const p=contour(room).points;
      for(let j=0;j<p.length&&!error;j++)for(let k=j+2;k<p.length;k++){
        if(j===0&&k===p.length-1)continue;
        if(G.intersect(p[j],p[(j+1)%p.length],p[k],p[(k+1)%p.length])){error='Изгиб пересекает другую стену.';break}
      }
    }
    if(error){write(room,i,previous);return error}
    return '';
  }
  function draw(ctx,room){
    ctx.save();
    room.vertices.forEach((_,i)=>{
      const d=data(room,i),p=d.handle;
      if(d.t){
        ctx.strokeStyle='#88b7c8';ctx.lineWidth=1;ctx.setLineDash([5,4]);ctx.beginPath();
        ctx.moveTo(d.a.x,d.a.y);ctx.lineTo(d.b.x,d.b.y);ctx.moveTo(d.mid.x,d.mid.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
      }
      ctx.fillStyle='#ffbf47';ctx.strokeStyle='#192532';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,8,0,7);ctx.fill();ctx.stroke();
      const text=+Math.abs(d.rise).toFixed(2)+' см';
      ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      const x=p.x+d.nx*32,y=p.y+d.ny*32,w=ctx.measureText(text).width+12;
      ctx.fillStyle='#182a35';ctx.fillRect(x-w/2,y-10,w,20);ctx.fillStyle='#ffce79';ctx.fillText(text,x,y);
    });
    ctx.restore();
  }
  function edit(d){
    const dlg=document.createElement('dialog');dlg.className='ss-edit';
    dlg.innerHTML='<form><strong>Изогнутая стена</strong><label>Прогиб, см <input inputmode="decimal" required></label><label><input type="radio" name="side" value="in"> Внутрь</label><label><input type="radio" name="side" value="out"> Наружу</label><p></p><button type="button">Отмена</button> <button type="button">Выпрямить</button> <button class="ss-primary">Применить</button></form>';
    const input=dlg.querySelector('input'),form=dlg.querySelector('form');
    input.value=+Math.abs(d.rise).toFixed(4);form.elements.side.value=d.rise<0?'in':'out';
    function save(v){
      const error=apply(d,v);if(error){dlg.querySelector('p').textContent=error;return}
      if(d.room.smart&&Math.abs(d.rise-v)>1e-5)SketchProject.graph().approximate=true;
      dlg.close();drawBlueprintCanvas();
    }
    const buttons=dlg.querySelectorAll('button');buttons[0].onclick=()=>dlg.close();buttons[1].onclick=()=>save(0);
    form.onsubmit=e=>{e.preventDefault();const n=input.value.trim().replace(',','.');
      if(!/^\d+(\.\d+)?$/.test(n)){dlg.querySelector('p').textContent='Введите прогиб в сантиметрах.';return}
      save(Number(n)*(form.elements.side.value==='in'?-1:1))};
    document.body.append(dlg);dlg.onclose=()=>dlg.remove();dlg.showModal();input.select();
  }
  let drag=null;
  function down(p){
    const r=activeBlueprintRoom(),d=r.vertices.map((_,i)=>data(r,i)).sort((a,b)=>G.dist(a.handle,p)-G.dist(b.handle,p))[0];
    if(!d||G.dist(d.handle,p)>24){showToast('Потяните жёлтую точку или нажмите на неё для ввода прогиба');return}
    drag={d,p};
  }
  function move(p){
    if(!drag)return;
    const {d,p:start}=drag;
    if(!drag.moved&&G.dist(p,start)<4)return;
    drag.moved=true;
    const rise=d.rise+((p.x-start.x)*d.nx+(p.y-start.y)*d.ny)*d.cm;
    const max=d.len*d.cm/2;
    drag.error=apply(d,Math.max(-max,Math.min(max,Math.round(rise*10)/10)));
    if(!drag.error)drawBlueprintCanvas();
  }
  function up(cancel=false){
    if(!drag)return false;
    const {d,moved,error}=drag;drag=null;
    if(cancel||error){write(d.room,d.i,d.t);if(error)showToast(error);drawBlueprintCanvas()}
    else if(!moved)edit(d);
    else if(d.room.smart){SketchProject.graph().approximate=true;drawBlueprintCanvas()}
    return true;
  }
  return {sweep,contour,outline,data,length,apply,edit,draw,down,move,up,get dragging(){return !!drag}};
})();


// The room perimeter and rings sit lower than the rounded central field.
const CeilingStep=(()=>{
    const defaults={enabled:false,width:0,length:0,drop:7,radius:25,light:true,outerLight:true,rings:0,tone:'warm'};
    function roomAxes(room){
        let longest=0,angle=0;
        room.vertices.forEach((a,i)=>{
            if(WallCurve.sweep(room,i))return;
            const b=room.vertices[(i+1)%room.vertices.length],length=SketchGeometry.dist(a,b);
            if(length<=longest)return;
            longest=length;
            angle=Math.atan2(b.y-a.y,b.x-a.x);
        });
        // Keep width associated with the more horizontal room axis.
        angle-=Math.round(angle/(Math.PI/2))*Math.PI/2;
        const cos=Math.cos(angle),sin=Math.sin(angle);
        const origin=room.vertices[0];
        return {
            toLocal(p){const x=p.x-origin.x,y=p.y-origin.y;return {x:x*cos+y*sin,y:-x*sin+y*cos};},
            toWorld(p){return {x:origin.x+p.x*cos-p.y*sin,y:origin.y+p.x*sin+p.y*cos};},
            projectDelta(dx,dy){return {x:dx*cos+dy*sin,y:-dx*sin+dy*cos};}
        };
    }
    function roomFootprint(room){
        if(room.vertices.length<3)return null;
        const axes=roomAxes(room);
        const boundary=WallCurve.contour(room).points.map(axes.toLocal);
        const xs=boundary.map(p=>p.x),ys=boundary.map(p=>p.y);
        const width=Math.max(...xs)-Math.min(...xs),length=Math.max(...ys)-Math.min(...ys);
        return {axes,boundary,width,length,cx:Math.min(...xs)+width/2,cy:Math.min(...ys)+length/2};
    }
    function roundedFrame(x,y,width,length,radius){
        const frame=[];
        for(const [cx,cy,start] of [[x+width-radius,y+radius,-Math.PI/2],[x+width-radius,y+length-radius,0],[x+radius,y+length-radius,Math.PI/2],[x+radius,y+radius,Math.PI]]){
            const count=radius>0?10:0;
            for(let i=0;i<=count;i++){
                const a=start+(count?i/count:0)*Math.PI/2;
                const point={x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a)};
                if(!frame.length||SketchGeometry.dist(point,frame.at(-1))>1e-6)frame.push(point);
            }
        }
        if(SketchGeometry.dist(frame[0],frame.at(-1))<1e-6)frame.pop();
        return frame;
    }
    function frameFits(frame,boundary){
        if(frame.length<3||!frame.every(p=>SketchGeometry.inside(p,boundary)))return false;
        for(let i=0;i<frame.length;i++)for(let j=0;j<boundary.length;j++){
            if(SketchGeometry.intersect(frame[i],frame[(i+1)%frame.length],boundary[j],boundary[(j+1)%boundary.length]))return false;
        }
        return true;
    }
    function fitInitialSettings(room,settings){
        const footprint=roomFootprint(room);
        if(!footprint)return null;
        const {boundary,cx,cy}=footprint;
        const scale=blueprintState.pxPerMeter/100;
        const min=20*scale;
        const width=Math.max(min,settings.width?settings.width*scale:footprint.width*.7);
        const length=Math.max(min,settings.length?settings.length*scale:footprint.length*.85);
        const centers=[];
        for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
            const dx=col*footprint.width/10,dy=row*footprint.length/10;
            centers.push({dx,dy});
        }
        centers.sort((a,b)=>Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy));
        let best=null,bestSize=0;
        const size=(target,fraction)=>min+(target-min)*fraction;
        for(const {dx,dy} of centers){
            const fits=fraction=>{
                const w=size(width,fraction),l=size(length,fraction);
                const radius=Math.min(settings.radius*scale,w/2,l/2);
                return frameFits(roundedFrame(cx+dx-w/2,cy+dy-l/2,w,l,radius),boundary);
            };
            if(!fits(bestSize))continue;
            let low=bestSize,high=1;
            if(fits(1))low=1;
            else for(let i=0;i<10;i++){
                const middle=(low+high)/2;
                if(fits(middle))low=middle;
                else high=middle;
            }
            if(best&&low<=bestSize)continue;
            best={dx,dy};bestSize=low;
            // Prefer a centered field even when it must be smaller to clear the walls.
            if((dx===0&&dy===0)||bestSize===1)break;
        }
        if(!best)return null;
        // Leave a small margin when the initial field had to shrink to fit.
        const fraction=bestSize===1?1:bestSize*.97;
        return {...settings,width:size(width,fraction)/scale,length:size(length,fraction)/scale,
            shiftXCm:best.dx/scale,shiftYCm:best.dy/scale};
    }
    function geometry(room,settings=room.ceilingStep){
        if(!settings?.enabled)return null;
        const footprint=roomFootprint(room);
        if(!footprint)return null;
        const {axes,boundary,cx,cy}=footprint;
        const scale=blueprintState.pxPerMeter/100;
        const width=settings.width?settings.width*scale:footprint.width*.7;
        const length=settings.length?settings.length*scale:footprint.length*.85;
        const radius=Math.min(Math.max(0,settings.radius)*scale,width/2,length/2);
        const x=cx-width/2+(Number(settings.shiftXCm)||0)*scale;
        const y=cy-length/2+(Number(settings.shiftYCm)||0)*scale;
        const localFrame=roundedFrame(x,y,width,length,radius);
        if(!frameFits(localFrame,boundary))return null;
        const frame=localFrame.map(axes.toWorld);
        const rings=[];
        for(const ring of room.items.filter(it=>it.type==='ceiling_ring')){
            const outer=ring.outerRadiusM*blueprintState.pxPerMeter,inner=ring.innerRadiusM*blueprintState.pxPerMeter;
            if(!(outer>inner&&inner>0))continue;
            if(!SketchGeometry.inside(ring,frame)||!frame.every((p,i)=>distToSegment(ring.x,ring.y,p.x,p.y,frame[(i+1)%frame.length].x,frame[(i+1)%frame.length].y)>outer))continue;
            if(rings.some(other=>SketchGeometry.dist(ring,other.center)<=outer+other.radius))continue;
            const circle=r=>Array.from({length:128},(_,i)=>({x:ring.x+r*Math.cos(i*Math.PI/64),y:ring.y+r*Math.sin(i*Math.PI/64)}));
            rings.push({center:ring,radius:outer,outer:circle(outer),inner:circle(inner)});
        }
        return {frame,rings,box:{x,y,width,length,axes},radius,drop:Math.min(.6,Math.max(.03,settings.drop/100||.07)),light:settings.light!==false,outerLight:settings.outerLight!==false};
    }
    function sync(room){
        const form=document.getElementById('bp-ceiling-step-form');
        if(!form?.elements)return;
        const settings={...defaults,...room.ceilingStep};
        settings.rings=room.items.filter(item=>item.ceilingStepReference).length;
        for(const key of Object.keys(defaults)){
            const field=form.elements.namedItem(key);
            if(!field)continue;
            if(typeof defaults[key]==='boolean')field.checked=settings[key];
            else field.value=key==='rings'?String(settings[key]):settings[key]||'';
        }
    }
    function update(form){
        const room=activeBlueprintRoom(),fields=form.elements;
        let settings={...defaults,...room.ceilingStep,enabled:fields.enabled.checked,
            rings:Number(fields.namedItem('rings').value),radius:Math.max(0,Number(fields.namedItem('radius').value)||0)};
        if(settings.enabled&&!room.ceilingStep?.enabled&&!geometry(room,settings)){
            settings=fitInitialSettings(room,settings)||settings;
        }
        if(settings.enabled&&!geometry(room,settings)){
            showToast('Центральное поле должно помещаться внутри комнаты. Уменьшите ширину или длину.');
            sync(room);return;
        }
        if(!applySettings(room,settings)){
            showToast('Выбранные кольца не помещаются рядом с другими контурами.');sync(room);return;
        }
        drawBlueprintCanvas();
    }
    function to3d(layout,toWorld){
        if(!layout)return null;
        const convert=loop=>loop.map(toWorld);
        return {...layout,frame:convert(layout.frame),rings:layout.rings.map(r=>({outer:convert(r.outer),inner:convert(r.inner)}))};
    }
    function applySettings(room,settings){
        if(!settings.enabled){room.ceilingStep=settings;return true;}
        const layout=geometry(room,settings);
        if(!layout)return false;
        const {x:left,y:top,width,length,axes}=layout.box;
        const ppm=blueprintState.pxPerMeter,scale=ppm/100;
        const vertical=length>=width;
        const radius=Math.min(width,length,Math.max(width,length)*.68)*.28/ppm;
        const positions=settings.rings===1?[.5]:settings.rings===2?[.24,.76]:[];
        const oldRings=room.items.filter(item=>item.ceilingStepReference);
        const rings=positions.map((t,i)=>({
            ...oldRings[i],
            type:'ceiling_ring',ceilingStepReference:true,
            ...axes.toWorld({
                x:left+width*(vertical ? .5 : t)+(oldRings[i]?.stepOffsetX||0)*scale,
                y:top+length*(vertical ? t : .5)+(oldRings[i]?.stepOffsetY||0)*scale
            }),
            outerRadiusM:oldRings[i]?.outerRadiusM??radius,
            innerRadiusM:oldRings[i]?.innerRadiusM??radius*.6
        }));
        const items=room.items.filter(item=>!item.ceilingStepReference).concat(rings);
        const preview=geometry({...room,items},settings);
        if(!preview||!rings.every(r=>preview.rings.some(candidate=>candidate.center===r)))return false;
        room.items=items;
        room.ceilingStep=settings;
        return true;
    }
    function handles(box){
        const {x,y,width,length}=box;
        return [
            {x,y:y+length/2,side:'left'},{x:x+width,y:y+length/2,side:'right'},
            {x:x+width/2,y,side:'top'},{x:x+width/2,y:y+length,side:'bottom'}
        ].map(p=>({...box.axes.toWorld(p),side:p.side}));
    }
    function offsets(room,layout){
        const {axes}=layout.box;
        const vertices=WallCurve.contour(room).points.map(axes.toLocal);
        const segments=layout.frame.map((p,i)=>[axes.toLocal(p),axes.toLocal(layout.frame[(i+1)%layout.frame.length])]);
        return blueprintLedWallDimensions({vertices},segments).map(d=>({...d,from:axes.toWorld(d.from),to:axes.toWorld(d.to)}));
    }
    function measurements(rooms){
        let level=0,ringTotal=0;
        for(const room of rooms){
            const layout=geometry(room);
            if(layout){
                const {width,length}=layout.box;
                level+=(2*(width+length)+(2*Math.PI-8)*layout.radius)/blueprintState.pxPerMeter;
            }
            for(const item of room.items){
                if(item.type!=='ceiling_ring')continue;
                const outer=Number(item.outerRadiusM),inner=Number(item.innerRadiusM);
                const outerLength=Number.isFinite(outer)&&outer>0?2*Math.PI*outer:0;
                const innerLength=Number.isFinite(inner)&&inner>0?2*Math.PI*inner:0;
                ringTotal+=outerLength+innerLength;
            }
        }
        return {level,ringTotal};
    }
    function showMeasurements(rooms){
        const pane=document.getElementById('bp-plan-ceiling-summary');
        if(!pane)return;
        const number=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2});
        const rows=[];
        const add=(name,length)=>{
            const row=document.createElement('div'),label=document.createElement('span'),value=document.createElement('strong');
            row.className='cad-property';
            label.textContent=name;
            value.textContent=number.format(length)+'\u00a0м';
            row.append(label,value);
            rows.push(row);
        };
        const {level,ringTotal}=measurements(rooms);
        if(level>0)add('Периметр уровня',level);
        if(ringTotal>0)add('Общий периметр колец',ringTotal);
        const curtainLength=blueprintRailLengthM(rooms,'curtain');
        if(curtainLength>0)add('Гардины',curtainLength);
        pane.replaceChildren(...rows);
    }
    function move(room,start,dx,dy){
        const scale=100/blueprintState.pxPerMeter;
        const local=start.box.axes.projectDelta(dx,dy);
        const settings={...start.settings,
            shiftXCm:(Number(start.settings.shiftXCm)||0)+local.x*scale,
            shiftYCm:(Number(start.settings.shiftYCm)||0)+local.y*scale
        };
        const shifted=new Map(start.rings.map(({item,x,y})=>[item,{...item,x:x+dx,y:y+dy}]));
        const preview=geometry({...room,items:room.items.map(item=>shifted.get(item)||item)},settings);
        if(!preview||[...shifted.values()].some(item=>!preview.rings.some(ring=>ring.center===item)))return false;
        room.ceilingStep=settings;
        for(const [item,position] of shifted){item.x=position.x;item.y=position.y;}
        drawBlueprintCanvas();
        return true;
    }
    function resize(room,start,side,dx,dy){
        const scale=100/blueprintState.pxPerMeter;
        const sign=side==='left'||side==='top'?-1:1;
        const horizontal=side==='left'||side==='right';
        const local=start.box.axes.projectDelta(dx,dy);
        const delta=(horizontal?local.x:local.y)*scale;
        const current=room.ceilingStep;
        const settings={...defaults,...current,...start.settings};
        settings.rings=room.items.filter(item=>item.ceilingStepReference).length;
        settings.width=start.box.width*scale;
        settings.length=start.box.length*scale;
        if(horizontal){
            settings.width+=2*delta*sign;
        }else{
            settings.length+=2*delta*sign;
        }
        if(settings.width<20||settings.length<20||!applySettings(room,settings))return false;
        sync(room);drawBlueprintCanvas();return true;
    }
    function ringGap(layout){
        if(layout.rings.length!==2)return null;
        const [a,b]=layout.rings;
        const dx=b.center.x-a.center.x,dy=b.center.y-a.center.y;
        const length=Math.hypot(dx,dy);
        if(length<=a.radius+b.radius)return null;
        const ux=dx/length,uy=dy/length;
        return {
            from:{x:a.center.x+a.radius*ux,y:a.center.y+a.radius*uy},
            to:{x:b.center.x-b.radius*ux,y:b.center.y-b.radius*uy},
            distanceCm:Math.round((length-a.radius-b.radius)/blueprintState.pxPerMeter*1000)/10,
            pair:[a.center,b.center],wallLetter:'Между кольцами'
        };
    }
    function moveRing(ring,axes,dx,dy){
        const trial={...ring,x:ring.x+dx,y:ring.y+dy};
        if(ring.ceilingStepReference){
            const offset=axes.projectDelta(dx,dy),cmPerPx=100/blueprintState.pxPerMeter;
            trial.stepOffsetX=(ring.stepOffsetX||0)+offset.x*cmPerPx;
            trial.stepOffsetY=(ring.stepOffsetY||0)+offset.y*cmPerPx;
        }
        return trial;
    }
    function placeRings(room,layout,moves){
        const next=geometry({...room,items:room.items.map(item=>moves.get(item)||item)});
        if(!next||layout.rings.some(({center})=>!next.rings.some(r=>r.center===(moves.get(center)||center))))return false;
        for(const [ring,trial] of moves)Object.assign(ring,trial);
        return true;
    }
    function adjustOffset(room,dimension,targetCm){
        const layout=geometry(room);
        if(!layout||!Number.isFinite(targetCm)||targetCm<0)return false;
        const {axes,width,length}=layout.box;
        const scale=blueprintState.pxPerMeter/100;
        const currentCm=SketchGeometry.dist(dimension.from,dimension.to)/scale;
        const delta=targetCm-currentCm;
        if(dimension.pair){
            if(targetCm<=0||!dimension.pair.every(ring=>layout.rings.some(r=>r.center===ring)))return false;
            const [a,b]=dimension.pair;
            const length=SketchGeometry.dist(a,b);
            if(!length)return false;
            const factor=delta*scale/(2*length);
            const dx=(b.x-a.x)*factor,dy=(b.y-a.y)*factor;
            return placeRings(room,layout,new Map([[a,moveRing(a,axes,-dx,-dy)],[b,moveRing(b,axes,dx,dy)]]));
        }
        const horizontal=dimension.kind==='width'||dimension.side==='left'||dimension.side==='right';
        const sign=dimension.side==='left'||dimension.side==='top'?1:-1;
        if(!dimension.ring){
            const settings={...defaults,...room.ceilingStep,
                rings:room.items.filter(item=>item.ceilingStepReference).length,
                width:dimension.kind==='width'?targetCm:width/scale-(horizontal?2*delta:0),
                length:dimension.kind==='length'?targetCm:length/scale-(horizontal?0:2*delta)
            };
            if(settings.width<20||settings.length<20)return false;
            const preview={...room};
            if(!applySettings(preview,settings))return false;
            const next=geometry(preview);
            if(layout.rings.some(({center})=>!center.ceilingStepReference&&!next.rings.some(other=>other.center===center)))return false;
            room.ceilingStep=preview.ceilingStep;
            room.items=preview.items;
            return true;
        }
        const ring=dimension.ring;
        if(!layout.rings.some(candidate=>candidate.center===ring))return false;
        const local=axes.toLocal(ring);
        const x=local.x+(horizontal?sign*delta*scale:0);
        const y=local.y+(horizontal?0:sign*delta*scale);
        const position=axes.toWorld({x,y});
        return placeRings(room,layout,new Map([[ring,moveRing(ring,axes,position.x-ring.x,position.y-ring.y)]]));
    }
    function editOffset(room,dimension){
        const overlay=document.createElement('div');
        overlay.className='cad-dimension-overlay';
        overlay.innerHTML='<form class="cad-dimension-dialog" role="dialog" aria-modal="true" aria-label="Изменить отступ"><label class="cad-dimension-label" for="bp-level-offset-input">Отступ</label><div class="cad-dimension-field"><input id="bp-level-offset-input" type="text" inputmode="decimal" required><span>см</span></div><p role="status"></p><div class="cad-dimension-actions"><button type="button">Отмена</button><button type="submit">Применить</button></div></form>';
        const form=overlay.querySelector('form'),input=form.querySelector('input'),status=form.querySelector('p');
        input.value=String(dimension.distanceCm).replace('.',',');
        const close=()=>overlay.remove();
        const title=dimension.kind==='width'?'Ширина уровня':dimension.kind==='length'?'Длина уровня':dimension.pair?'Расстояние между кольцами':'Отступ';
        form.setAttribute('aria-label',title);
        form.querySelector('label').textContent=title;
        form.querySelector('button[type=button]').onclick=close;
        overlay.onclick=e=>{if(e.target===overlay)close();};
        form.onkeydown=e=>{if(e.key==='Escape')close();};
        form.onsubmit=e=>{
            e.preventDefault();
            const value=input.value.trim().replace(',','.');
            if(!/^\d+(?:\.\d+)?$/.test(value)){
                status.textContent='Введите неотрицательное число в сантиметрах.';return;
            }
            const applied=dimension.apply?dimension.apply(Number(value)):adjustOffset(room,dimension,Number(value));
            if(!applied){
                status.textContent=dimension.kind==='length'||dimension.kind==='width'
                   ?'Размер должен быть от 20 см. Уровень и кольца должны помещаться в комнате.'
                    :'При таком отступе контуры выходят за границу или пересекаются.';return;
            }
            close();sync(room);drawBlueprintCanvas();
        };
        document.body.append(overlay);input.focus();input.select();
    }
    function isLower(layout,p){
        if(!layout)return false;
        if(!SketchGeometry.inside(p,layout.frame))return true;
        return layout.rings.some(r=>SketchGeometry.inside(p,r.outer)&&!SketchGeometry.inside(p,r.inner));
    }
    function splitLines(layout,segments){
        if(!layout)return segments;
        const loops=[layout.frame,...layout.rings.flatMap(r=>[r.outer,r.inner])];
        return segments.flatMap(([a,b])=>{
            const ts=[0,1];
            for(const loop of loops)for(let i=0;i<loop.length;i++){
                const hit=SketchGeometry.intersect(a,b,loop[i],loop[(i+1)%loop.length]);
                if(hit&&hit.t>1e-6&&hit.t<1-1e-6)ts.push(hit.t);
            }
            ts.sort((x,y)=>x-y);
            return ts.slice(1).flatMap((t,i)=>{
                const start=ts[i];
                if(t-start<1e-6)return [];
                const ends=[SketchGeometry.mix(a,b,start),SketchGeometry.mix(a,b,t)];
                ends.lower=isLower(layout,SketchGeometry.mix(a,b,(start+t)/2));
                return [ends];
            });
        });
    }
    return {geometry,sync,update,to3d,handles,offsets,measurements,showMeasurements,move,resize,ringGap,editOffset,isLower,splitLines};
})();

