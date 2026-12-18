(() => {
    'use strict';
    // Render only while interacting or settling a changed scene. No idle RAF loop.
    window.createRoom3DPowerScheduler = function ({engine, scene, overlay}) {
        let disposed=false, blurred=false, timer=null, raf=null, last=-Infinity, settleUntil=0, motionActive=false;
        const keys=new Set(),unbind=[];
        const now=()=>performance.now();
        const paused=()=>disposed||document.hidden||blurred;
        const cancel=()=>{if(timer!==null)clearTimeout(timer);if(raf!==null)cancelAnimationFrame(raf);timer=null;raf=null;};
        const frame=()=>{
            raf=null;if(paused())return;
            last=now();engine.beginFrame();scene.render();engine.endFrame();
            if(motionActive||keys.size||now()<settleUntil)schedule();
        };
        function schedule(){
            if(paused()||timer!==null||raf!==null)return;
            const delay=Math.max(0,1000/30-(now()-last));
            timer=setTimeout(()=>{timer=null;if(!paused())raf=requestAnimationFrame(frame);},delay);
        }
        function requestRender(){settleUntil=now()+200;schedule();}
        const bind=(target,name,fn)=>{target.addEventListener(name,fn);unbind.push(()=>target.removeEventListener(name,fn));};
        const stop=()=>{motionActive=false;keys.clear();cancel();};
        const sceneTarget=target=>target?.tagName==='CANVAS'||Boolean(target?.closest?.('.room3d-joystick'));
        // A held or lost pointer does not mean the camera is moving.
        bind(overlay,'pointerdown',e=>{if(sceneTarget(e.target))requestRender();});
        bind(overlay,'pointermove',e=>{if(e.buttons&&sceneTarget(e.target))requestRender();});
        bind(overlay,'room3d-motion',e=>{motionActive=!paused()&&Boolean(e.detail?.active);requestRender();});
        bind(overlay,'lostpointercapture',()=>{motionActive=false;requestRender();});
        bind(window,'pointercancel',()=>{motionActive=false;requestRender();});
        for(const name of ['wheel','click','input','change'])bind(overlay,name,requestRender);
        bind(window,'keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)){keys.add(e.code);requestRender();}});
        bind(window,'keyup',e=>{if(keys.delete(e.code))requestRender();});
        bind(window,'blur',()=>{blurred=true;stop();});
        bind(window,'pagehide',()=>{blurred=true;stop();});
        bind(window,'pageshow',()=>{blurred=false;requestRender();});
        bind(window,'focus',()=>{blurred=false;requestRender();});
        bind(document,'visibilitychange',()=>{if(document.hidden)stop();else{blurred=false;requestRender();}});
        bind(window,'resize',()=>{if(!paused()){engine.resize();requestRender();}});
        const observer=scene.onDataLoadedObservable?.add(requestRender);
        scene.executeWhenReady(requestRender);
        settleUntil=now()+500;schedule();
        return ()=>{disposed=true;stop();unbind.forEach(fn=>fn());if(observer)scene.onDataLoadedObservable.remove(observer);};
    };
})();
