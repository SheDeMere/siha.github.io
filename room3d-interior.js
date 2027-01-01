(() => {
    'use strict';

    async function buildWhiteRoom({ B, scene, points, height, tier = null, curvedRuns = [], openings = [], triangulate, material, box, isClosed }) {
        const triangles = triangulate(points.flatMap(point => [point.x, point.z]));
        if (!triangles.length) throw new Error('Не удалось построить поверхности. Проверьте контур комнаты.');

        const kit = await B.SceneLoader.LoadAssetContainerAsync('models/', 'white-room.glb', scene, undefined, '.glb');
        if (isClosed()) {
            kit.dispose();
            return null;
        }
        kit.addAllToScene();
        const pieces = new Map(kit.meshes.map(mesh => [mesh.name, mesh]));
        const floor = pieces.get('OakFloor').material;
        const wall = pieces.get('WhiteWalls').material;
        const ceiling = wall.clone('SIHA ceiling');
        const finish = pieces.get('WindowFrame').material;
        kit.meshes.forEach(mesh => mesh.setEnabled(false));
        for (const surface of [wall, ceiling, finish]) {
            surface.albedoColor.set(1, 1, 1);
            surface.metallic = 0;
        }
        wall.roughness = .87;
        wall.backFaceCulling = false;
        ceiling.backFaceCulling = false;
        ceiling.roughness = 1;
        ceiling.metallic = 0;
        ceiling.clearCoat.isEnabled = false;
        finish.roughness = .48;
        finish.clearCoat.intensity = .35;
        floor.roughness = .68;
        floor.clearCoat.intensity = .2;
        floor.backFaceCulling = false;

        const plaster={
            color:wall.albedoTexture,
            bump:wall.bumpTexture||new B.Texture('textures/wall-normal.jpg',scene)
        };
        plaster.bump.level=.42;
        const lower=tier?height-tier.drop:height;
        const stepLightMeshes=[];
        let outerStepMesh=null;
        let stepLightMaterial=null;
        function horizontalSurface(name, y, surface, up, outline=points, holes=[]) {
            const vertices=[...outline,...holes.flat()];
            let offset=outline.length;
            const starts=holes.map(h=>{const start=offset;offset+=h.length;return start;});
            const indices=holes.length||outline!==points?triangulate(vertices.flatMap(p=>[p.x,p.z]),starts,2):triangles;
            const mesh = new B.Mesh(name, scene);
            const data = new B.VertexData();
            data.positions = vertices.flatMap(point => [point.x, y, point.z]);
            data.indices = [];
            for (let i = 0; i < indices.length; i += 3) {
                const [a, b, c] = indices.slice(i, i + 3);
                const p = vertices[a], q = vertices[b], r = vertices[c];
                const cross = (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
                data.indices.push(a, ...((cross > 0) === up ? [b, c] : [c, b]));
            }
            data.uvs = vertices.flatMap(point => [point.x / 4, point.z / 4]);
            data.normals = [];
            B.VertexData.ComputeNormals(data.positions, data.indices, data.normals);
            data.applyToMesh(mesh);
            mesh.material = surface;
            return mesh;
        }
        const floorMesh = horizontalSurface('white-room-floor', 0, floor, true);
        if(!tier)horizontalSurface('white-room-ceiling',height,ceiling,false);
        else{
            horizontalSurface('lower-ceiling-border',lower,ceiling,false,points,[tier.frame]);
            horizontalSurface('white-room-ceiling',height,ceiling,false,tier.frame,tier.rings.map(r=>r.outer));
            for(const ring of tier.rings){
                horizontalSurface('lower-ceiling-ring',lower,ceiling,false,ring.outer,[ring.inner]);
                horizontalSurface('upper-ceiling-circle',height,ceiling,false,ring.inner);
            }
            const light=stepLightMaterial=material('ceiling-step-led','#ffce99',.8);
            light.unlit=true;light.backFaceCulling=false;
            light.zOffset=-2;
            light.imageProcessingConfiguration=new B.ImageProcessingConfiguration();
            light.imageProcessingConfiguration.toneMappingEnabled=false;
            light.emissiveColor=B.Color3.FromHexString('#ffb76e');
            function rim(name,loop,bottom,top,surface){
                const mesh=new B.Mesh(name,scene),data=new B.VertexData();
                data.positions=[];data.indices=[];data.normals=[];data.uvs=[];
                for(let i=0;i<loop.length;i++){
                    const {x,z}=loop[i],j=i*2,k=((i+1)%loop.length)*2;
                    data.positions.push(x,bottom,z,x,top,z);
                    data.indices.push(j,j+1,k,k,j+1,k+1);
                    data.uvs.push(i/loop.length,0,i/loop.length,1);
                }
                B.VertexData.ComputeNormals(data.positions,data.indices,data.normals);
                data.applyToMesh(mesh);mesh.material=surface;return mesh;
            }
            for(const loop of [tier.frame,...tier.rings.flatMap(r=>[r.outer,r.inner])]){
                rim('ceiling-step-riser',loop,lower,height,ceiling);
                // The underside of the diffuser stays visible from the room.
                const diffuser=new B.Mesh('ceiling-step-light',scene),data=new B.VertexData();
                data.positions=[];data.indices=[];data.normals=[];data.uvs=[];
                for(let i=0;i<loop.length;i++){
                    const p=loop[i],a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length];
                    const len=Math.hypot(b.x-a.x,b.z-a.z)||1;
                    const nx=-(b.z-a.z)/len*.012,nz=(b.x-a.x)/len*.012;
                    const j=i*2,k=((i+1)%loop.length)*2;
                    data.positions.push(p.x+nx,lower-.009,p.z+nz,p.x-nx,lower-.009,p.z-nz);
                    data.indices.push(j,k,j+1,j+1,k,k+1);
                    data.uvs.push(i/loop.length,0,i/loop.length,1);
                }
                B.VertexData.ComputeNormals(data.positions,data.indices,data.normals);
                data.applyToMesh(diffuser);diffuser.material=light;
                if(loop===tier.frame)outerStepMesh=diffuser;
                diffuser.setEnabled(tier.light&&(diffuser!==outerStepMesh||tier.outerLight!==false));
                stepLightMeshes.push(diffuser);
            }
        }
        floorMesh.receiveShadows = true;

        const skirting = material('painted-skirting', '#f0efec', .72);
        const doorPaint = material('door-painted-wood', '#e8e6e1', .58);
        const doorInset = material('door-inset-panel', '#dedbd5', .66);
        const handleMetal = material('door-handle-metal', '#9c958c', .27);
        handleMetal.metallic = .72;
        const glass = material('window-glass', '#c0d8e5', .08);
        glass.alpha = .36;
        glass.transparencyMode = B.Material.MATERIAL_ALPHABLEND;
        glass.backFaceCulling = false;
        const glazingSeal = material('window-glazing-seal', '#6c7880', .65);
        const recess = material('ceiling-shadow-gap', '#55524f', .92);
        const cove = material('cove-diffuser', '#fff1d9', .62);
        cove.unlit=true;
        cove.imageProcessingConfiguration=new B.ImageProcessingConfiguration();
        cove.imageProcessingConfiguration.toneMappingEnabled=false;
        cove.imageProcessingConfiguration.exposure=1;
        const washMaterial = new B.StandardMaterial('soft-cove-wall-wash', scene);
        washMaterial.backFaceCulling = false;
        washMaterial.disableLighting = true;
        washMaterial.alphaMode = B.Engine.ALPHA_ADD;
        washMaterial.alpha = 0;
        const coveMeshes = [];
        const shadowGapMeshes = [];

        const edgeSign = Math.sign(points.reduce((area, point, i) => {
            const next = points[(i + 1) % points.length];
            return area + point.x * next.z - next.x * point.z;
        }, 0));
        const windowLights = [];

        // One continuous strip of triangles per arc. The floor and ceiling use
        // the very same samples, including the final join back to point zero.
        const curvedEdges=new Set();
        for(const [first,last] of curvedRuns){
            const mesh=new B.Mesh('curved-plaster',scene),data=new B.VertexData();
            data.positions=[];data.indices=[];data.uvs=[];data.normals=[];
            let length=0;
            for(let j=first;j<=last;j++){
                const p=points[j%points.length],n=(j-first)*2;
                if(j>first){
                    const prev=points[j-1];
                    length+=Math.hypot(p.x-prev.x,p.z-prev.z);
                    curvedEdges.add(j-1);
                    const quad=[n-2,n-1,n,n,n-1,n+1];
                    data.indices.push(...(edgeSign>0?quad:quad.reverse()));
                }
                data.positions.push(p.x,0,p.z,p.x,height,p.z);
                data.uvs.push(length,0,length,height);
            }
            B.VertexData.ComputeNormals(data.positions,data.indices,data.normals);
            data.applyToMesh(mesh);mesh.material=wall;mesh.receiveShadows=true;
        }
        points.forEach((a, i) => {
            const b = points[(i + 1) % points.length];
            const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
            if (length < .001) return;
            const ux = dx / length, uz = dz / length, nx = -uz * edgeSign, nz = ux * edgeSign;
            const angle = -Math.atan2(dz, dx);
            const at = (along, y, inward = 0) => new B.Vector3(a.x + ux * along + nx * inward, y, a.z + uz * along + nz * inward);
            const part = (name, along, y, w, h, d, inward, surface) => {
                const position = at(along, y, inward);
                return box(name, w, h, d, position.x, y, position.z, angle, surface);
            };
            const wallPart = (along, y, w, h) => {
                if(w<=.001||h<=.001)return;
                const mesh = part('white-plaster', along, y, w, h, .16, -.08, wall);
                mesh.receiveShadows = true;
                if(y-h/2<=.001)part('skirting', along, .04, w, .08, .016, .005, skirting);
            };
            const mid = length / 2;
            shadowGapMeshes.push(part('shadow-gap', mid, lower - .023, length, .047, .017, .006, recess));
            coveMeshes.push(part('cove-diffuser', mid, lower - .0065, length, .013, .016, .008, cove));

            const wash = new B.Mesh('cove-reflected-light', scene);
            const washData = new B.VertexData();
            const stops = [[.013, .75], [.07, .51], [.16, .23], [.34, .065], [.65, 0]];
            washData.positions = stops.flatMap(([depth]) => {
                const left = at(0, lower - depth, .002);
                const right = at(length, lower - depth, .002);
                return [left.x, left.y, left.z, right.x, right.y, right.z];
            });
            washData.colors = stops.flatMap(([, alpha]) => [1, 1, 1, alpha, 1, 1, 1, alpha]);
            washData.indices = stops.slice(1).flatMap((_, j) => {
                const k = j * 2;
                return [k, k + 1, k + 2, k + 1, k + 3, k + 2];
            });
            washData.applyToMesh(wash);
            wash.hasVertexAlpha = true;
            wash.material = washMaterial;
            coveMeshes.push(wash);

            if(curvedEdges.has(i)){
                part('skirting',mid,.04,length+.001,.08,.016,.005,skirting);
                return;
            }
            const wallOpenings = openings.filter(item => item.wallIdx === i && (item.type === 'window' || item.type === 'door') && length > .3).map(item => {
                const width = Math.min(Math.max(.15, Number(item.widthCm || (item.type === 'door' ? 90 : 120)) / 100), length - .08);
                const half = width / 2;
                const center = Math.max(half + .04, Math.min(length - half - .04, (Number(item.t) || 0) * length));
                return { ...item, width, center, start: center - half, end: center + half };
            }).sort((a,b) => a.start - b.start);
            if (!wallOpenings.length) {
                wallPart(mid, height / 2, length, height);
                return;
            }
            let cursor = 0;
            wallOpenings.forEach(opening => {
                if(opening.start<cursor-.01 || opening.end<=cursor+.1)return;
                const start=Math.max(cursor,opening.start),end=opening.end,width=end-start,center=(start+end)/2;
                wallPart((cursor+start)/2,height/2,start-cursor,height);
                if(opening.type==='window'){
                    const bottom=Math.min(.78,height*.28),windowHeight=Math.max(.55,Math.min(1.48,height-bottom-.35));
                    const top=bottom+windowHeight;
                    wallPart(center,bottom/2,width,bottom);
                    wallPart(center,(height+top)/2,width,height-top);
                    // White inner/outer frame, dark rubber seal and two glazed sashes.
                    part('window-reveal-left',start+.025,bottom+windowHeight/2,.05,windowHeight,.16,-.08,wall);
                    part('window-reveal-right',end-.025,bottom+windowHeight/2,.05,windowHeight,.16,-.08,wall);
                    part('window-frame-left',start+.035,bottom+windowHeight/2,.07,windowHeight+.05,.13,-.045,finish);
                    part('window-frame-right',end-.035,bottom+windowHeight/2,.07,windowHeight+.05,.13,-.045,finish);
                    part('window-frame-top',center,top-.028,width,.065,.13,-.045,finish);
                    part('window-frame-bottom',center,bottom+.028,width,.065,.13,-.045,finish);
                    part('window-seal-left',start+.075,bottom+windowHeight/2,.014,windowHeight-.12,.018,-.01,glazingSeal);
                    part('window-seal-right',end-.075,bottom+windowHeight/2,.014,windowHeight-.12,.018,-.01,glazingSeal);
                    part('window-seal-top',center,top-.075,width-.15,.014,.018,-.01,glazingSeal);
                    part('window-seal-bottom',center,bottom+.075,width-.15,.014,.018,-.01,glazingSeal);
                    part('window-glass',center,bottom+windowHeight/2,width-.14,windowHeight-.14,.012,.005,glass);
                    part('window-mullion',center,bottom+windowHeight/2,.055,windowHeight-.07,.09,.015,finish);
                    part('window-sill',center,bottom+.012,width+.11,.03,.24,.025,finish);
                    const light=new B.SpotLight('window-daylight',at(center,bottom+windowHeight*.7,.14),new B.Vector3(nx,-.39,nz),Math.PI*.94,1.1,scene);
                    light.diffuse.set(.91,.95,1);light.range=Math.max(8,length*3);light.specular.set(.2,.2,.2);
                    windowLights.push(light);
                }else{
                    const doorHeight=Math.min(2.12,height-.08);
                    wallPart(center,(height+doorHeight)/2,width,height-doorHeight);
                    part('door-jamb-left',start+.025,doorHeight/2,.05,doorHeight,.15,-.025,finish);
                    part('door-jamb-right',end-.025,doorHeight/2,.05,doorHeight,.15,-.025,finish);
                    part('door-frame-top',center,doorHeight-.025,width,.05,.15,-.025,finish);
                    const swing=(opening.flip?-1:1)*Math.PI/6;
                    const cos=Math.cos(swing),sin=Math.sin(swing);
                    const leafX=ux*cos+nx*sin,leafZ=uz*cos+nz*sin;
                    const faceX=nx*cos-ux*sin,faceZ=nz*cos-uz*sin;
                    const hinge=at(start+.045,0);
                    const leafWidth=width-.09,leafAngle=-Math.atan2(leafZ,leafX);
                    const leafPart=(name,along,y,w,h,d,face,surface)=>box(name,w,h,d,
                        hinge.x+along*leafX+face*faceX,y,hinge.z+along*leafZ+face*faceZ,leafAngle,surface);
                    leafPart('door-leaf',leafWidth/2,doorHeight/2,leafWidth,doorHeight-.07,.045,0,doorPaint);
                    for(const panelY of [doorHeight*.32,doorHeight*.7]){
                        leafPart('door-panel',leafWidth/2,panelY,Math.max(.02,width-.25),doorHeight*.28,.008,.025,doorInset);
                    }
                    leafPart('door-handle',Math.max(leafWidth/2,leafWidth-.105),Math.min(1.03,doorHeight*.48),
                        Math.min(.1,leafWidth),.022,.06,.05,handleMetal);
                }
                cursor=end;
            });
            wallPart((cursor+length)/2,height/2,length-cursor,height);
        });

        const environment = new B.HDRCubeTexture('models/daylight.hdr', scene, 128);
        const sky = scene.createDefaultSkybox(environment, true, 80, .12);

        return {
            ceiling,
            stepLightMeshes,
            setStepLight(enabled,outerEnabled=true){for(const mesh of stepLightMeshes)mesh.setEnabled(enabled&&(mesh!==outerStepMesh||outerEnabled));},
            setStepTone(color){
                if(!stepLightMaterial)return;
                stepLightMaterial.albedoColor.copyFrom(color);
                stepLightMaterial.emissiveColor.copyFrom(color);
            },
            setWallFinish(finishName,color){
                wall.albedoColor.copyFrom(color);
                wall.albedoTexture=finishName==='smooth'?null:plaster.color;
                wall.bumpTexture=finishName==='smooth'?null:plaster.bump;
                wall.roughness=finishName==='smooth'?.65:.87;
            },
            contourLightMeshes: coveMeshes.filter(mesh=>mesh.material===cove),
            setDaylight(day) {
                for (const light of windowLights) light.intensity = day ? 2.8 : 0;
                scene.environmentIntensity = day ? .18 : .021;
                if (sky) sky.setEnabled(day);
            },
            setContour(active, brightness, color) {
                for (const mesh of shadowGapMeshes) mesh.setEnabled(!active);
                for (const mesh of coveMeshes) mesh.setEnabled(active && brightness > 0);
                cove.albedoColor.copyFrom(color.scale(brightness/1.6));
                cove.emissiveColor.copyFrom(color.scale(brightness/1.6));
                cove.emissiveIntensity = 1;
                washMaterial.emissiveColor.copyFrom(color);
                washMaterial.alpha = Math.min(brightness * .55, .9);
            }
        };
    }

    window.buildWhiteRoom = buildWhiteRoom;
})();
