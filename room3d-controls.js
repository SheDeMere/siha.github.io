(() => {
    'use strict';
    // Coordinates are in metres; keep the camera's near plane clear of every wall.
    function inside(points, x, z) {
        let result = false;
        for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const a = points[i], b = points[j];
            if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) result = !result;
        }
        return result;
    }
    function wallDistance(points, x, z) {
        let best = Infinity;
        points.forEach((a, i) => {
            const b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz;
            const t = len2 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / len2)) : 0;
            best = Math.min(best, Math.hypot(x - a.x - t * dx, z - a.z - t * dz));
        });
        return best;
    }
    window.createRoom3DControls = function ({ B, camera, canvas, scene, overlay, points, height, lookAt }) {
        const margin = 0.22, minimumFov = 0.65, maximumFov = 1.22;
        const valid = (x, z) => inside(points, x, z) && wallDistance(points, x, z) >= margin;
        let start = { x: camera.position.x, z: camera.position.z };
        if (!valid(start.x, start.z)) {
            const xs = points.map(p => p.x), zs = points.map(p => p.z), minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
            let best = null, bestScore = -Infinity;
            // Find an interior position with wall clearance, preferring the intended corner.
            for (let i = 0; i <= 50; i++) for (let j = 0; j <= 50; j++) {
                const x = minX + (maxX - minX) * i / 50, z = minZ + (maxZ - minZ) * j / 50;
                if (!inside(points, x, z)) continue;
                const distance = wallDistance(points, x, z);
                const score = (distance >= margin ? 1000 : 0) + Math.min(distance, margin) * 10 - Math.hypot(x - start.x, z - start.z);
                if (score > bestScore) { best = { x, z }; bestScore = score; }
            }
            if (best) start = best;
        }
        camera.position.x = start.x; camera.position.z = start.z;
        camera.position.y = Math.min(1.05, height * .4); camera.minZ = .04; camera.fov = 1.05;
        camera.setTarget(new B.Vector3(lookAt.x, height * .93, lookAt.z));
        const initial = { position: camera.position.clone(), rotation: camera.rotation.clone(), fov: camera.fov };
        const pressed = new Set(); let drag = null;
        let joystick=null,stickPointer=null,stickX=0,stickY=0,motionActive=false;
        function notifyMotion(active){if(active===motionActive)return;motionActive=active;overlay.dispatchEvent(new CustomEvent('room3d-motion',{detail:{active}}));}
        function stopStick(){stickPointer=null;stickX=0;stickY=0;notifyMotion(false);if(joystick)joystick.style.setProperty('--stick-offset','translate(0px,0px)');}
        function move(forward, right) {
            const yaw = camera.rotation.y, dx = Math.sin(yaw) * forward + Math.cos(yaw) * right, dz = Math.cos(yaw) * forward - Math.sin(yaw) * right;
            const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .04));
            for (let i = 0; i < steps; i++) {
                const x = camera.position.x + dx / steps, z = camera.position.z + dz / steps;
                if (valid(x, z)) { camera.position.x = x; camera.position.z = z; }
                else {
                    if (valid(x, camera.position.z)) camera.position.x = x;
                    if (valid(camera.position.x, z)) camera.position.z = z;
                }
            }
        }
        function zoom(amount) { camera.fov = Math.max(minimumFov, Math.min(maximumFov, camera.fov + amount)); }
        function pointerDown(e) { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; canvas.setPointerCapture(e.pointerId); e.preventDefault(); }
        function pointerMove(e) { if (!drag || drag.id !== e.pointerId) return; camera.rotation.y += (e.clientX - drag.x) * .004; camera.rotation.x = Math.max(-1.35, Math.min(1.35, camera.rotation.x + (e.clientY - drag.y) * .004)); drag.x = e.clientX; drag.y = e.clientY; }
        function pointerUp(e) { if (drag && drag.id === e.pointerId) drag = null; }
        function wheel(e) { e.preventDefault(); zoom(Math.sign(e.deltaY) * .08); }
        function keydown(e) { if (!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code) || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; pressed.add(e.code); e.preventDefault(); }
        function keyup(e) { pressed.delete(e.code); }
        function blur() { pressed.clear(); drag = null; stopStick(); }
        function visibilityChange(){if(document.hidden)blur();}
        document.addEventListener('visibilitychange',visibilityChange);
        canvas.addEventListener('pointerdown', pointerDown); canvas.addEventListener('pointermove', pointerMove); canvas.addEventListener('pointerup', pointerUp); canvas.addEventListener('pointercancel', pointerUp); canvas.addEventListener('lostpointercapture', pointerUp); canvas.addEventListener('wheel', wheel, { passive: false });
        window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup); window.addEventListener('blur', blur); window.addEventListener('pagehide', blur);
        const controls = document.createElement('div'); controls.className = 'room3d-controls';
        controls.innerHTML = '<div class="room3d-control-buttons"><button type="button" data-action="forward" aria-label="Вперёд">↑</button><button type="button" data-action="left" aria-label="Влево">←</button><button type="button" data-action="back" aria-label="Назад">↓</button><button type="button" data-action="right" aria-label="Вправо">→</button><button type="button" data-action="zoom-in" aria-label="Приблизить">+</button><button type="button" data-action="zoom-out" aria-label="Отдалить">−</button><button type="button" data-action="reset">Сбросить вид</button></div>';
        overlay.appendChild(controls);
        const android=window.Capacitor?.getPlatform?.()==='android'||/Android/i.test(navigator.userAgent);
        if(android){
            controls.classList.add('room3d-controls-joystick');
            controls.innerHTML='<div class="room3d-joystick" role="group" aria-label="Джойстик движения камеры"><span class="room3d-stick-arrows" aria-hidden="true">↑<br>←　→<br>↓</span><span class="room3d-stick-knob" aria-hidden="true"></span></div>';
            joystick=controls.querySelector('.room3d-joystick');
            const updateStick=e=>{
                const bounds=joystick.getBoundingClientRect(),radius=bounds.width*.3;
                let x=(e.clientX-bounds.left-bounds.width/2)/radius,y=(e.clientY-bounds.top-bounds.height/2)/radius;
                const length=Math.hypot(x,y);if(length>1){x/=length;y/=length;}
                stickX=Math.abs(x)<.08?0:x;stickY=Math.abs(y)<.08?0:y;notifyMotion(Boolean(stickX||stickY));
                joystick.style.setProperty('--stick-offset',`translate(${x*radius}px,${y*radius}px)`);
            };
            joystick.addEventListener('pointerdown',e=>{if(stickPointer!==null)return;stickPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);updateStick(e);e.preventDefault();});
            joystick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer){updateStick(e);e.preventDefault();}});
            for(const event of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(event,e=>{if(e.pointerId===stickPointer)stopStick();});
        }
        controls.addEventListener('click', e => {
            const button = e.target.closest('button'); if (!button) return;
            const action = button.dataset.action;
            if (action === 'forward') move(.25, 0); else if (action === 'back') move(-.25, 0); else if (action === 'left') move(0, -.25); else if (action === 'right') move(0, .25); else if (action === 'zoom-in') zoom(-.1); else if (action === 'zoom-out') zoom(.1); else if (action === 'reset') { camera.position.copyFrom(initial.position); camera.rotation.copyFrom(initial.rotation); camera.fov = initial.fov; }
        });
        const observer = scene.onBeforeRenderObservable.add(() => {
            const delta = Math.min(scene.getEngine().getDeltaTime(), 50) / 1000, speed = 1.5 * delta;
            const forward = Number(pressed.has('KeyW') || pressed.has('ArrowUp')) - Number(pressed.has('KeyS') || pressed.has('ArrowDown'));
            const right = Number(pressed.has('KeyD') || pressed.has('ArrowRight')) - Number(pressed.has('KeyA') || pressed.has('ArrowLeft'));
            const length = Math.hypot(forward, right); if (length) move(forward / length * speed, right / length * speed);
            if(stickPointer!==null)move(-stickY*speed,stickX*speed);
        });
        return () => { blur(); scene.onBeforeRenderObservable.remove(observer); canvas.removeEventListener('pointerdown', pointerDown); canvas.removeEventListener('pointermove', pointerMove); canvas.removeEventListener('pointerup', pointerUp); canvas.removeEventListener('pointercancel', pointerUp); canvas.removeEventListener('lostpointercapture', pointerUp); canvas.removeEventListener('wheel', wheel); window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup); window.removeEventListener('blur', blur); window.removeEventListener('pagehide', blur); document.removeEventListener('visibilitychange',visibilityChange); controls.remove(); };
    };
})();

