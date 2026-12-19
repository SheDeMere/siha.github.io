// Edit a copy: invalid contours and cancelled changes never affect the plan.
function sketchCorner(source,edge,point,remove){
  const G=SketchGeometry,g=structuredClone(source);
  const fail=msg=>{throw Error(msg)};
  if(remove!==undefined){
    const v=remove,faces=g.faces.filter(f=>f.includes(v));
    if(faces.length!==1||faces[0].length<=3||g.extra.flat().includes(v))
      fail('Нельзя удалить общий угол или оставить меньше трёх углов.');
    if(g.locks.some(c=>c.ids.includes(v)))fail('Сначала снимите фиксацию примыкающих размеров.');
    if(g.diags.flat().includes(v))fail('Угол связан с диагональю.');
    const f=faces[0];f.splice(f.indexOf(v),1);
    // Keep indices of the remaining vertices stable by moving only the last node.
    const last=g.p.length-1,replace=i=>i===last?v:i;
    g.p[v]=g.p[last];g.p.pop();
    for(const k of ['faces','diags','extra'])g[k]=g[k].map(ids=>ids.map(replace));
    for(const c of g.locks)c.ids=c.ids.map(replace);
    const arcs={};
    for(const [key,t] of Object.entries(g.arcs)){
      const ids=key.split(':').map(Number);if(ids.includes(v))continue;
      const [a,b]=ids.map(replace);arcs[G.key(a,b)]=a<b?t:-t;
    }
    g.arcs=arcs;
  }else{
    const [a,b]=edge,k=G.key(a,b),t=G.sweep(g,a,b);
    const u=point.u;
    if(u<.025||u>.975)fail('Нажмите дальше от существующего угла.');
    if(g.locks.some(c=>c.ids.includes(a)&&c.ids.includes(b)))fail('Снимите фиксацию стены перед делением.');
    const id=g.p.push(G.along(g.p[a],g.p[b],t,u))-1;
    for(const f of g.faces){
      const i=G.sides(f).findIndex(e=>G.key(...e)===k);
      if(i>=0)f.splice(i+1,0,id);
    }
    if(t){delete g.arcs[k];g.arcs[G.key(a,id)]=t*u;g.arcs[G.key(id,b)]=-t*(1-u)}
  }
  const targets=SketchSolver.targets(g);
  for(const lock of g.locks){
    const target=targets.find(c=>SketchSolver.id(c)===SketchSolver.id(lock));
    if(target)lock.label=target.label;
  }
  const msg=SketchValidator.check(g);if(msg)fail(msg);
  g.approximate=true;return g;
}
const SketchCanvas=(()=>{
  const {dist,project}=SketchGeometry;
  const colors={ink:'#ffd16f',diag:'#84a9ff',leader:'#be97fc'};
  function attach(canvas,notice,labels,tap){
    const ctx=canvas.getContext('2d');
    let strokes=[],undo=[],redo=[],tool='pencil',selected=null,gesture=null,group=1,grid=true;
    let z=1,x=0,y=0,w,h,frame=0,preview=null,focus=[];
    function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
    function draw(){
      frame=0;
      const ratio=Math.min(devicePixelRatio||1,2);
      w=canvas.clientWidth;h=canvas.clientHeight;
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      if(grid){
        const step=z*24*(z<.6?4:1);
        ctx.strokeStyle='#253442';ctx.lineWidth=1;ctx.beginPath();
        for(let i=x%step;i<w;i+=step){ctx.moveTo(i,0);ctx.lineTo(i,h)}
        for(let j=y%step;j<h;j+=step){ctx.moveTo(0,j);ctx.lineTo(w,j)}
        ctx.stroke();
      }
      ctx.translate(x,y);ctx.scale(z,z);ctx.lineCap='round';ctx.lineJoin='round';
      function path(pts,color,width){
        ctx.strokeStyle=color;ctx.lineWidth=width/z;ctx.beginPath();
        ctx.moveTo(pts[0].x,pts[0].y);for(const v of pts)ctx.lineTo(v.x,v.y);ctx.stroke();
      }
      labels(preview,v=>({x:x+z*v.x,y:y+z*v.y}),w,h);
      if(!preview)for(const s of strokes)path(s.p,s===selected?'#ff8b67':colors[s.tool]||'#e4f1fa',s===selected?5:2.5);
      if(preview){
        const G=SketchGeometry;
        for(const [a,b] of [...G.edges(preview),...preview.diags]){
          path([...G.sample(preview,a,b),preview.p[b]],focus.includes(a)&&focus.includes(b)?'#ff955f':'#48d5ef',3);
        }
        ctx.font='bold '+13/z+'px sans-serif';ctx.textAlign='center';
        preview.p.forEach(({x,y},i)=>{
          ctx.fillStyle=focus.includes(i)?'#ff9b60':'#62d4ed';ctx.beginPath();ctx.arc(x,y,5/z,0,7);ctx.fill();
          ctx.fillStyle='#132533';ctx.fillRect(x-18/z,y-26/z,36/z,17/z);
          ctx.fillStyle='#fff';ctx.fillText(SketchSolver.name(i),x,y-13/z);
        });
      }
    }
    function checkpoint(){undo.push(strokes);if(undo.length>80)undo.shift();redo=[];strokes=strokes.slice()}
    function nearest(p){
      let best=16/z,result;
      for(const s of strokes)s.p.forEach((v,i)=>{
        const d=dist(p,project(p,v,s.p[i+1]||v));if(d<best){best=d;result=s}
      });
      return result;
    }
    function local(e){
      const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left-x)/z,y:(e.clientY-r.top-y)/z};
    }
    function zoom(f,p={x:w/2,y:h/2}){
      const next=Math.max(.003,Math.min(10,z*f));x=p.x+(x-p.x)*next/z;y=p.y+(y-p.y)*next/z;z=next;invalidate();
    }
    canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,{x:e.offsetX,y:e.offsetY})};
    canvas.onpointerdown=e=>{
      if(gesture||e.button!==0)return;
      e.preventDefault();canvas.setPointerCapture(e.pointerId);
      const p=local(e),mode=preview?'pan':tool;
      gesture={id:e.pointerId,p,mode,start:{x:e.clientX,y:e.clientY}};
      if(preview&&tap(p,z,true)){gesture.mode="vertex";return}
      if(mode==='pan')return;
      selected=null;
      if(mode==='select'){
        selected=nearest(p);if(selected){gesture.base=selected.p;checkpoint();strokes[strokes.indexOf(selected)]=selected={...selected}}
        notice(selected?'Перетащите штрих или выберите его назначение':'Выберите штрих',selected);
      }else{
        checkpoint();
        if(mode==='erase'){const s=nearest(p);strokes=strokes.filter(a=>a!==s)}
        else{
          if(mode==='ink'){
            const last=strokes.at(-1);
            if(last?.tool==='ink'&&last.group===group){
              const b=SketchInk.bounds(last.p);
              if(dist(b.c,p)>Math.max(58/z,2.4*Math.max(b.h,b.w)))group++;
            }
          }
          gesture.stroke={tool:mode,p:[p],eps:2.4/z,group};strokes.push(gesture.stroke);
        }
      }
      invalidate();
    };
    function move(e){
      if(!gesture||e.pointerId!==gesture.id)return;
      const p=local(e),{mode,p:a,stroke,base}=gesture;
      if(mode==='vertex')return;
      if(mode==='pan'){x+=(p.x-a.x)*z;y+=(p.y-a.y)*z}
      else if(mode==='erase'){const s=nearest(p);if(s)strokes=strokes.filter(v=>v!==s)}
      else if(mode==='select'){if(base)selected.p=base.map(v=>({x:v.x+p.x-a.x,y:v.y+p.y-a.y}))}
      else if(['line','diag','wall','leader'].includes(mode))stroke.p[1]=p;
      else if(dist(p,stroke.p.at(-1))*z>.8)stroke.p.push(p);
      invalidate();
    }
    canvas.onpointermove=e=>{
      const list=e.getCoalescedEvents?.();if(list?.length)list.forEach(move);else move(e);
    };
    canvas.onpointerup=e=>{
      if(gesture?.id!==e.pointerId)return;
      move(e);const {start,mode,p}=gesture;gesture=null;
      if(preview){
        const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>6;
        if(!moved||mode==='vertex')tap(p,z,false,moved?local(e):null);
      }
    };
    canvas.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null};
    function fit(){
      const points=preview?.p||strokes.flatMap(s=>s.p);if(!points.length)return;
      const b=SketchInk.bounds(points);
      z=Math.max(.02,Math.min(6,(canvas.clientWidth-112)/(b.w||1),(canvas.clientHeight-150)/(b.h||1)));
      x=canvas.clientWidth/2-b.c.x*z;y=canvas.clientHeight/2-b.c.y*z;
    }
    const observer=new ResizeObserver(()=>{if(preview)fit();invalidate()});observer.observe(canvas);
    return {
      get strokes(){return strokes},
      tool(t){tool=t;selected=null;group++;invalidate()},
      action(a){
        if(a==='plus'||a==='minus')return zoom(a==='plus'?1.25:.8);
        if(a==='fit')fit();
        if(a==='undo'&&undo.length){redo.push(strokes);strokes=undo.pop()}
        if(a==='redo'&&redo.length){undo.push(strokes);strokes=redo.pop()}
        if(a==='clear'&&confirm('Очистить эскиз?')){checkpoint();strokes=[]}
        if(a==='grid')grid=!grid;
        if(a==='next'){group++;notice('Напишите следующий размер')}
        if(selected&&a.startsWith('role-')){
          checkpoint();strokes[strokes.indexOf(selected)]={...selected,tool:a.slice(5),group:++group};
        }
        selected=null;invalidate();
      },
      preview(g,refit=true){preview=g;focus=[];if(refit)fit();invalidate()},
      focus(ids){focus=ids;invalidate()},
      destroy(){observer.disconnect();cancelAnimationFrame(frame)}
    };
  }
  return {attach};
})();
const SmartSketch=(()=>{
  const G=SketchGeometry,S=SketchSolver;
  const wait=()=>new Promise(resolve=>setTimeout(resolve,25));
  const tools={pencil:'Карандаш',line:'Прямая',diag:'Диагональ',ink:'Размер от руки',leader:'Выноска',select:'Выбор',erase:'Ластик',pan:'Рука'};
  const hints={pencil:'Обведите комнату одним штрихом или нарисуйте стены по отдельности.',line:'Проведите прямую стену от угла до угла.',diag:'Соедините две вершины одной комнаты.',ink:'Напишите одно значение. Перед следующей надписью нажмите «Следующий размер».',leader:'Проведите линию от подписи к нужной стене или углу.',select:'Нажмите на штрих, чтобы переместить его или изменить его назначение.',erase:'Проведите по лишним штрихам.',pan:'Потяните холст для перемещения.'};
  function open(){
    if(document.getElementById('siha-sketch'))return;
    const root=document.createElement('dialog');root.id='siha-sketch';
    root.innerHTML=`
      <header><strong>Умный чертёж</strong><span>Рисование от руки</span>
      <label>Единицы <select id="ss-unit"><option>мм</option><option selected>см</option><option>м</option></select></label>
      <button data-a="exit">Закрыть</button></header>
      <nav>${Object.entries(tools).map(([k,v])=>'<button data-tool="'+k+'">'+v+'</button>').join('')}
      <button data-a="undo" aria-label="Отменить">↶</button><button data-a="redo" aria-label="Повторить">↷</button>
      <button data-a="grid" aria-pressed="true">Сетка</button><button data-a="clear">Очистить</button></nav>
      <nav class="ss-tools" hidden><button data-mode="size">Размеры</button><button data-mode="add">+ Добавить угол</button><button data-mode="remove">− Удалить угол</button><button data-a="revert">↶ Отменить</button></nav><div class="ss-main"><div class="ss-board"><canvas></canvas><div class="ss-labels"></div>
      <div class="ss-zoom"><button data-a="minus">−</button><button data-a="fit">Весь план</button><button data-a="plus">+</button></div>
      <div class="ss-role" hidden><button data-a="role-wall">Стена</button><button data-a="role-diag">Диагональ</button><button data-a="role-ink">Надпись</button></div>
      </div></div>
      <footer><span role="status"></span><button hidden data-a="next">Следующий размер</button>
      <button hidden data-a="back">К эскизу</button><button class="ss-primary" data-a="convert">Преобразовать в 2D</button></footer>`;
    document.body.append(root);root.showModal();
    const $=s=>root.querySelector(s),btn=$('[data-a=convert]'),unit=$('#ss-unit');
    let busy=false,solution,current='pencil',changed=true;
    function notice(msg,selection){
      $('[role=status]').textContent=msg;$('.ss-role').hidden=!selection;
    }
    const engine=SketchCanvas.attach($('canvas'),notice,labels,tap);
    function mode(t){
      current=t;engine.tool(t);notice(hints[t]);
      root.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===t)));
      $('[data-a=next]').hidden=t!=='ink';
    }
    mode('pencil');
    function close(){engine.destroy();root.close();root.remove()}
    const tools2=$('.ss-tools'),layer=$('.ss-labels');
    let action='size',pending=[],history=[];
    const dimensions=g=>S.targets(g).filter(c=>c.kind!=='angle');
    const factor=()=>({'мм':1,'см':10,'м':1000}[unit.value]);
    function labels(g,screen,w,h){
      layer.replaceChildren();if(!g||!w||!h)return;
      const obstacles=g.p.map(v=>({a:screen(v),b:screen(v),pad:17}));
      const items=dimensions(g).map(c=>{
        const [i,j]=c.ids,a=screen(g.p[i]),b=screen(g.p[j]),t=G.sweep(g,i,j);
        const mid=G.along(a,b,t,.5),len=G.dist(a,b)||1;
        const offset=c.kind==='radius'?-24:24;
        const lock=g.locks.find(l=>S.id(l)===S.id(c));
        const value=(lock?.value??S.measure(g,c))/factor();
        const text=(c.kind==='radius'?'R ':c.kind==='diag'?'D ':'')+(g.approximate&&!lock?'≈ ':'')+(+value.toFixed(2))+' '+unit.value;
        obstacles.push({a,b,pad:3});
        return {c,text,lock,x:mid.x+(b.y-a.y)*offset/len,y:mid.y-(b.x-a.x)*offset/len,w:Math.max(66,text.length*7+16),h:30};
      }).filter(l=>l.x>-80&&l.x<w+80&&l.y>-25&&l.y<h+25);
      for(const {box,c,text,lock} of layoutBlueprintLabels(items,obstacles,w,h)){
        const b=document.createElement('button');b.textContent=text;b.title=c.label;b.classList.toggle('locked',!!lock);
        Object.assign(b.style,{left:box.x+'px',top:box.y+'px',width:box.w+'px'});
        b.onclick=()=>edit(c);layer.append(b);
      }
    }
    function select(t){
      action=t;
      tools2.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===t)));
      notice(t==='add'?'Нажмите на стену, затем перетащите новый угол.':t==='remove'?'Нажмите на угол для удаления.':
        (solution.approximate?'Предварительный план · ≈ без подтверждения. ':'')+'Нажмите на размер или потяните угол.');
    }
    function refresh(refit=true){
      engine.preview(solution,refit);select('size');
      $('[data-a=revert]').disabled=!history.length;
      btn.textContent=pending.length?'Проверить подписи ('+pending.length+')':'Открыть в 2D';
    }
    function commit(g,refit=true){
      const error=SketchValidator.check(g);if(error)throw Error(error);
      history.push(solution);if(history.length>50)history.shift();solution=g;refresh(refit);
    }
    function edit(c,ink){
      if(pending.length&&!ink)return edit(pending[0].c,pending[0].ink);
      const dialog=document.createElement('dialog');dialog.className='ss-edit';
      const options=dimensions(solution),old=solution.locks.find(l=>S.id(l)===S.id(c));
      dialog.innerHTML='<form><strong></strong><select aria-label="Привязка"></select><label>Размер, '+unit.value+' <input inputmode="decimal" required></label><p></p><button type="button">Отмена</button> <button type="button" class="unlock"></button> <button class="ss-primary">Применить</button></form>';
      const input=dialog.querySelector('input'),sel=dialog.querySelector('select'),remove=dialog.querySelector('.unlock');
      dialog.querySelector('strong').textContent=ink?'Проверьте подпись':c.label;
      sel.hidden=!ink;
      options.forEach(t=>sel.add(new Option(t.label,S.id(t),false,S.id(c)===S.id(t))));
      sel.onchange=()=>{c=options[sel.selectedIndex];engine.focus(c.ids)};
      input.value=ink?ink.text:+((old?.value??S.measure(solution,c))/factor()).toFixed(4);
      dialog.querySelector('button').onclick=()=>dialog.close();
      remove.hidden=!old&&!ink;remove.textContent=ink?'Пропустить':'Снять фиксацию';
      remove.onclick=()=>{
        if(ink)pending.shift();
        else commit({...solution,locks:solution.locks.filter(l=>l!==old),approximate:true},false);
        dialog.close();refresh(false);
      };
      dialog.querySelector('form').onsubmit=e=>{
        e.preventDefault();
        try{
          const p=SketchInk.parse(input.value,unit.value);
          if(!p||p.angle)throw Error('Введите положительную длину.');
          const locks=solution.locks.filter(l=>S.id(l)!==S.id(c)).concat({...c,value:p.value});
          const result=S.plan(solution,locks,false);
          if(result.bad.length)throw Error('Конфликт размеров. Проверьте фиксации.');
          result.g.locks=locks;commit(result.g);
          if(ink)pending.shift();dialog.close();refresh();
        }catch(error){dialog.querySelector('p').textContent=error.message}
      };
      engine.focus(c.ids);root.append(dialog);dialog.showModal();input.select();
      dialog.onclose=()=>{dialog.remove();engine.focus([])};
    }
    function tap(p,z,down,end){
      const g=solution;if(!g)return false;
      const vertex=g.p.map((q,i)=>({i,d:G.dist(q,p)*z})).sort((a,b)=>a.d-b.d)[0];
      const hit=vertex.d<18;
      if(down)return hit;
      try{
        if(pending.length)return notice('Сначала проверьте подписи.');
        if(action==='remove'){
          if(!hit)return notice('Нажмите точно на вершину.');
          return commit(sketchCorner(g,null,null,vertex.i),false);
        }
        if(end&&hit){
          const next=structuredClone(g);next.p[vertex.i]=end;
          const pins=['x','y'].map(kind=>({kind,ids:[vertex.i],value:end[kind]}));
          const result=S.solve(next,[...g.locks,...pins]);
          if(result.bad.length)throw Error('Перемещению мешает зафиксированный размер.');
          result.g.approximate=true;return commit(result.g,false);
        }
        let best=19,chosen;
        for(const c of dimensions(g)){
          if(c.kind==='radius')continue;
          const [i,j]=c.ids,pts=[...G.sample(g,i,j),g.p[j]];
          for(let k=1;k<pts.length;k++){
            const q=G.project(p,pts[k-1],pts[k]),d=G.dist(p,q)*z;
            if(d<best){best=d;chosen={c,u:(k-1+q.u)/(pts.length-1)}}
          }
        }
        if(!chosen)return;
        if(action==='size')return edit(chosen.c);
        const ids=chosen.c.ids;
        if(!g.faces.some(f=>G.sides(f).some(e=>G.key(...e)===G.key(...ids))))throw Error('Выберите стену помещения.');
        commit(sketchCorner(g,ids,chosen),false);
      }catch(error){notice(error.message)}
    }
    function showReview(on){
      tools2.hidden=!on;$('nav').hidden=on;$('[data-a=back]').hidden=!on;
      $('[data-a=next]').hidden=on||current!=='ink';$('header span').textContent=on?'2D-чертёж':'Рисование от руки';
      if(!on){engine.preview(null);btn.textContent='Преобразовать в 2D';notice(hints[current])}
    }
    async function stage(s){notice(s+'…');await wait()}
    async function convert(){
      if(!tools2.hidden){
        if(pending.length)return edit(pending[0].c,pending[0].ink);
        if(!confirm('Заменить текущий план? Несохранённые изменения текущего плана будут потеряны. Сохранённые проекты останутся.'))return;
        SketchProject.install(solution);close();return;
      }
      busy=true;root.inert=true;
      try{
        if(changed){
          await stage('Анализ рисунка');
          const {walls,groups,leaders}=SketchAssociation.separate(engine.strokes);
          await stage('Распознавание геометрии');
          const tolerances=walls.map(s=>s.eps).sort((a,b)=>a-b);
          const g=SketchStrokes.recognize(walls,(tolerances[tolerances.length>>1]||2.4)*3.75);
          await stage('Распознавание размеров');
          pending=groups.map(paths=>SketchInk.read(paths)).filter(ink=>!ink.text.endsWith('°')).map(ink=>({ink,c:SketchAssociation.match(g,dimensions(g),ink,leaders)}));
          await stage('Построение чертежа');
          const result=S.plan(g,[]);
          await stage('Проверка точности');
          const msg=SketchValidator.check(result.g);if(msg)throw Error(msg);
          solution=result.g;history=[];changed=false;
        }
        showReview(true);refresh();
      }catch(e){notice(e.message)}
      finally{busy=false;root.inert=false}
    }
    unit.onchange=()=>{if(!tools2.hidden)refresh(false)};
    function exit(){if(!busy&&(!engine.strokes.length||confirm('Закрыть без переноса? Штрихи не сохранятся.')))close()}
    root.oncancel=e=>{e.preventDefault();exit()};
    root.onclick=e=>{
      if(busy)return;
      const {tool,a}=e.target.dataset;
      if(e.target.dataset.mode)return select(e.target.dataset.mode);
      if(a==='revert'&&history.length){solution=history.pop();return refresh()}
      if(tool)return mode(tool);
      if(!a)return;
      if(a==='exit')return exit();
      if(a==='back')return showReview(false);
      if(a==='convert')return convert();
      
      if(a==='grid')e.target.setAttribute('aria-pressed',String(e.target.getAttribute('aria-pressed')!=='true'));
      if(['undo','redo','clear'].includes(a)||a.startsWith('role-'))changed=true;
      engine.action(a);$('.ss-role').hidden=true;
    };
    $('canvas').addEventListener('pointerdown',()=>{if(tools2.hidden&&current!=='pan')changed=true});
  }
  return {open};
})();
