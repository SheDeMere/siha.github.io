const SketchCanvas=(()=>{
  const {dist,project}=SketchGeometry;
  const colors={ink:'#ffd16f',diag:'#84a9ff',leader:'#be97fc'};
  function attach(canvas,notice){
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
      for(const s of strokes)path(s.p,s===selected?'#ff8b67':colors[s.tool]||'#e4f1fa',s===selected?5:2.5);
      if(preview){
        const G=SketchGeometry;
        for(const [a,b] of [...G.edges(preview),...preview.diags]){
          path([...G.sample(preview,a,b),preview.p[b]],focus.includes(a)&&focus.includes(b)?'#ff955f':'#48d5ef',3);
        }
        ctx.font='bold '+13/z+'px sans-serif';ctx.textAlign='center';
        preview.p.forEach(({x,y},i)=>{
          ctx.fillStyle=focus.includes(i)?'#ff9b60':'#62d4ed';ctx.beginPath();ctx.arc(x,y,5/z,0,7);ctx.fill();
          ctx.fillStyle='#132533';ctx.fillRect(x-18/z,y-26/z,36/z,17/z);
          ctx.fillStyle='#fff';ctx.fillText('V'+(i+1),x,y-13/z);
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
      const next=Math.max(.15,Math.min(10,z*f));x=p.x+(x-p.x)*next/z;y=p.y+(y-p.y)*next/z;z=next;invalidate();
    }
    canvas.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12,{x:e.offsetX,y:e.offsetY})};
    canvas.onpointerdown=e=>{
      if(gesture||e.button!==0)return;
      e.preventDefault();canvas.setPointerCapture(e.pointerId);
      const p=local(e),mode=preview?'pan':tool;
      gesture={id:e.pointerId,p,mode};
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
    canvas.onpointerup=e=>{move(e);if(gesture?.id===e.pointerId)gesture=null};
    canvas.onlostpointercapture=e=>{if(gesture?.id===e.pointerId)gesture=null};
    function fit(){
      const points=preview?.p||strokes.flatMap(s=>s.p);if(!points.length)return;
      const b=SketchInk.bounds(points);
      z=Math.max(.02,Math.min(6,(canvas.clientWidth-70)/(b.w||1),(canvas.clientHeight-70)/(b.h||1)));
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
      preview(g){preview=g;focus=[];fit();invalidate()},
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
      <div class="ss-main"><div class="ss-board"><canvas></canvas>
      <div class="ss-zoom"><button data-a="minus">−</button><button data-a="fit">Весь план</button><button data-a="plus">+</button></div>
      <div class="ss-role" hidden><button data-a="role-wall">Стена</button><button data-a="role-diag">Диагональ</button><button data-a="role-ink">Надпись</button></div>
      </div><aside hidden></aside></div>
      <footer><span role="status"></span><button hidden data-a="next">Следующий размер</button>
      <button hidden data-a="back">К эскизу</button><button class="ss-primary" data-a="convert">Преобразовать в 2D</button></footer>`;
    document.body.append(root);root.showModal();
    const $=s=>root.querySelector(s),aside=$('aside'),btn=$('[data-a=convert]'),unit=$('#ss-unit');
    let busy=false,source,solution,entries=[],current='pencil',changed=true;
    function notice(msg,selection){
      $('[role=status]').textContent=msg;$('.ss-role').hidden=!selection;
    }
    const engine=SketchCanvas.attach($('canvas'),notice);
    function mode(t){
      current=t;engine.tool(t);notice(hints[t]);
      root.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===t)));
      $('[data-a=next]').hidden=t!=='ink';
    }
    mode('pencil');
    function close(){engine.destroy();root.close();root.remove()}
    function reset(){
      solution=null;btn.textContent='Проверить размеры';engine.preview(source);
      notice('Заполните известные размеры. Пустые поля будут рассчитаны.');
    }
    function review(g,groups,leaders){
      source=g;entries=[];changed=false;aside.hidden=false;
      const targets=S.targets(g),walls=targets.filter(c=>c.kind==='length'&&!G.sweep(g,...c.ids));
      const opts=list=>list.map((t,i)=>'<option value="'+i+'">'+t.label+'</option>').join('');
      const nodes=g.p.map((p,i)=>'<option value="'+i+'">V'+(i+1)+'</option>').join('');
      aside.innerHTML=`<h3>Точный 2D-чертёж</h3><p>${g.faces.length-g.holes.filter(Boolean).length} комн. · ${g.holes.filter(Boolean).length} колонн · ${g.p.length} вершин</p>
        <section id="ss-ink"></section>
        <button data-a="right">Отметить углы ≈ 90°</button>
        <p>Введите замеры в выбранных единицах или с обозначением мм, см, м. Углы в градусах.</p>
        <section id="ss-fields"></section>
        <h4>Дополнительная связь</h4>
        <select id="ss-kind"><option value="distance">Расстояние между вершинами</option><option value="parallel">Параллельность</option><option value="perp">Перпендикулярность</option></select>
        <div id="ss-pairs"><select>${nodes}</select><select>${nodes}</select></div>
        <div id="ss-walls" hidden><select>${opts(walls)}</select><select>${opts(walls)}</select></div>
        <button data-a="add">+ Добавить связь</button><section id="ss-extra"></section>`;
      $('#ss-kind').onchange=()=>{
        $('#ss-pairs').hidden=$('#ss-kind').value!=='distance';$('#ss-walls').hidden=!$('#ss-pairs').hidden;
      };
      function row(c,section,ink){
        const el=document.createElement('div');el.className='ss-row';
        const relation=['perp','parallel'].includes(c.kind);
        el.innerHTML=(ink?'<select aria-label="Привязка">'+opts(targets)+'</select>':'<span>'+c.label+'</span>')+
          (relation?'':'<input aria-label="'+c.label+'" placeholder="'+(c.kind==='angle'?'°':'—')+'">')+
          (ink?'<label><input type="checkbox"> Верно</label>':'')+(section==='#ss-fields'?'':'<button aria-label="Удалить связь">×</button>');
        $(section).append(el);
        const input=el.querySelector('input:not([type])'),check=el.querySelector('[type=checkbox]');
        const entry={c,el,input,check};entries.push(entry);
        if(ink){
          el.classList.add('ss-pending');input.value=ink.text;
          const sel=el.querySelector('select');sel.value=targets.indexOf(c);
          sel.onchange=()=>{entry.c=targets[+sel.value];check.checked=false;engine.focus(entry.c.ids)};
          input.oninput=()=>check.checked=false;
        }
        el.onfocusin=el.onclick=()=>engine.focus(entry.c.ids);
        const del=el.querySelector('button');
        if(del)del.onclick=()=>{entries=entries.filter(a=>a!==entry);el.remove();reset()};
      }
      if(groups.length)$('#ss-ink').innerHTML='<p>Проверьте распознанные подписи и их привязку. Исправьте неразборчивые значения.</p>';
      for(const paths of groups){
        const ink=SketchInk.read(paths);row(SketchAssociation.match(g,targets,ink,leaders),'#ss-ink',ink);
      }
      targets.forEach(c=>row(c,'#ss-fields'));
      $('[data-a=right]').onclick=()=>{
        reset();
        for(const e of entries)if(!e.check&&e.c.kind==='angle'&&!e.input.value&&Math.abs(S.measure(g,e.c)-90)<7&&!entries.some(a=>a.check&&a.c===e.c))e.input.value='90';
        notice('Проверьте отмеченные углы. Удалите 90 там, где угол не прямой.');
      };
      $('[data-a=add]').onclick=()=>{
        const kind=$('#ss-kind').value,isDist=kind==='distance';
        const [i,j]=Array.from($(isDist?'#ss-pairs':'#ss-walls').querySelectorAll('select'),s=>+s.value);
        if(i===j||!isDist&&(!walls[i]||!walls[j]))return notice('Выберите два разных элемента.');
        const ids=isDist?[i,j]:[...walls[i].ids,...walls[j].ids];
        const label=isDist?'V'+(i+1)+' ↔ V'+(j+1):walls[i].label+(kind==='perp'?' ⟂ ':' ∥ ')+walls[j].label;
        row({kind,ids,label},'#ss-extra');reset();aside.scrollTop=aside.scrollHeight;
      };
      aside.oninput=()=>{if(solution)reset()};
      reset();
    }
    function read(){
      let first=null;const locks=[];
      for(const {el,c,input,check} of entries){
        el.classList.remove('ss-bad');
        if(!check&&input&&!input.value.trim())continue;
        const parsed=input?SketchInk.parse(input.value,c.kind==='angle'?'°':unit.value):{value:0,angle:false};
        if(!parsed||parsed.angle!==(c.kind==='angle')||check&&!check.checked){
          el.classList.add('ss-bad');first??=el;continue;
        }
        locks.push({...c,value:parsed.value});
      }
      if(first){first.scrollIntoView({block:'nearest'});throw Error('Исправьте размер или подтвердите распознанную подпись.')}
      return locks;
    }
    function showReview(on){
      aside.hidden=!on;$('nav').hidden=on;$('[data-a=back]').hidden=!on;
      $('[data-a=next]').hidden=on||current!=='ink';$('header span').textContent=on?'Точный 2D-чертёж':'Рисование от руки';
      if(!on){engine.preview(null);solution=null;btn.textContent='Преобразовать в 2D';notice(hints[current])}
    }
    async function stage(s){notice(s+'…');await wait()}
    async function convert(){
      if(solution&&!aside.hidden){
        if(!confirm('Заменить текущий план проверенным чертежом? Несохранённые изменения текущего плана будут потеряны. Сохранённые проекты останутся.'))return;
        SketchProject.install(solution);close();return;
      }
      busy=true;root.setAttribute('aria-busy','true');root.inert=true;
      try{
        if(aside.hidden){
          if(changed){
            await stage('Анализ рисунка');
            const {walls,groups,leaders}=SketchAssociation.separate(engine.strokes);
            await stage('Распознавание геометрии');
            const tolerances=walls.map(s=>s.eps).sort((a,b)=>a-b);
            const g=SketchStrokes.recognize(walls,(tolerances[tolerances.length>>1]||2.4)*3.75);
            await stage('Распознавание размеров');review(g,groups,leaders);
          }
          showReview(true);reset();
        }
        const locks=read();
        await stage('Построение чертежа');
        const result=S.solve(source,locks,true);
        await stage('Проверка точности');
        if(result.bad.length){
          const bad=entries.filter(e=>result.bad.some(c=>S.id(c)===S.id(e.c)));
          bad.forEach(e=>e.el.classList.add('ss-bad'));bad[0]?.el.scrollIntoView({block:'nearest'});
          engine.focus(result.bad.flatMap(c=>c.ids));throw Error('Конфликт размеров или решение не найдено. Проверьте выделенные значения.');
        }
        if(result.missing){
          const pending=entries.filter(e=>e.input&&!e.input.value&&!locks.some(c=>S.id(c)===S.id(e.c)));
          const next=pending[0];
          if(next){engine.focus(next.c.ids);next.el.scrollIntoView({block:'nearest'})}
          throw Error('Нужно ещё независимых замеров — минимум '+result.missing+'. '+(next?'Уточните «'+next.c.label+'» или добавьте связь.':'Укажите расстояния между вершинами.'));
        }
        const msg=SketchValidator.check(result.g);if(msg)throw Error(msg);
        solution=result.g;solution.locks=locks;engine.preview(solution);
        for(const {c,input} of entries)if(input&&!input.value)input.placeholder=+S.measure(solution,c).toFixed(2)+(c.kind==='angle'?'°':' мм');
        const area=solution.faces.reduce((sum,f,i)=>sum+G.metrics(solution,f).area*(solution.holes[i]?-1:1),0);
        btn.textContent='Открыть в 2D';notice('Проверено · '+(area/1e6).toFixed(2)+' м². Введённые размеры будут зафиксированы.');
      }catch(e){notice(e.message)}
      finally{busy=false;root.inert=false;root.removeAttribute('aria-busy')}
    }
    unit.onchange=()=>{if(!aside.hidden){reset();notice('Проверьте единицы всех значений без подписи.')}};
    function exit(){if(!busy&&(!engine.strokes.length||confirm('Закрыть без переноса? Штрихи не сохранятся.')))close()}
    root.oncancel=e=>{e.preventDefault();exit()};
    root.onclick=e=>{
      if(busy)return;
      const {tool,a}=e.target.dataset;
      if(tool)return mode(tool);
      if(!a)return;
      if(a==='exit')return exit();
      if(a==='back')return showReview(false);
      if(a==='convert')return convert();
      if(a==='right'||a==='add')return;
      if(a==='grid')e.target.setAttribute('aria-pressed',String(e.target.getAttribute('aria-pressed')!=='true'));
      if(['undo','redo','clear'].includes(a)||a.startsWith('role-'))changed=true;
      engine.action(a);$('.ss-role').hidden=true;
    };
    $('canvas').addEventListener('pointerdown',()=>{if(aside.hidden&&current!=='pan')changed=true});
  }
  return {open};
})();
