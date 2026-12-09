(() => {
    'use strict';

    async function buildWhiteRoom({ B, scene, points, height, windowIndex, triangulate, material, box, isClosed }) {
        const triangles = triangulate(points.flatMap(point => [point.x, point.z]));
        if (!triangles.length) throw new Error('Не удалось построить поверхности. Проверьте контур комнаты.');

        const kit = await B.SceneLoader.LoadAssetContainerAsync('models/', 'white-room.glb?v=1', scene, undefined, '.glb');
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
        const templateMeshes = ['OakFloor', 'WhiteWalls', 'CeilingFinish'].map(name => pieces.get(name));
        templateMeshes.forEach(mesh => mesh.setEnabled(false));
        for (const surface of [wall, ceiling, finish]) {
            surface.albedoColor.set(1, 1, 1);
            surface.metallic = 0;
        }
        wall.roughness = .87;
        wall.backFaceCulling = false;
        ceiling.backFaceCulling = false;
        finish.roughness = .48;
        finish.clearCoat.intensity = .35;
        floor.roughness = .68;
        floor.clearCoat.intensity = .2;
        floor.backFaceCulling = false;

        function horizontalSurface(name, y, surface, up) {
            const mesh = new B.Mesh(name, scene);
            const data = new B.VertexData();
            data.positions = points.flatMap(point => [point.x, y, point.z]);
            data.indices = [];
            for (let i = 0; i < triangles.length; i += 3) {
                const [a, b, c] = triangles.slice(i, i + 3);
                const p = points[a], q = points[b], r = points[c];
                const cross = (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
                data.indices.push(a, ...((cross > 0) === up ? [b, c] : [c, b]));
            }
            data.uvs = points.flatMap(point => [point.x / 4, point.z / 4]);
            data.normals = [];
            B.VertexData.ComputeNormals(data.positions, data.indices, data.normals);
            data.applyToMesh(mesh);
            mesh.material = surface;
            return mesh;
        }
        const floorMesh = horizontalSurface('white-room-floor', 0, floor, true);
        horizontalSurface('white-room-ceiling', height, ceiling, false);
        floorMesh.receiveShadows = true;

        // Keep the ready-made window's bevels, sash and trim. Only its outer
        // dimensions change when it is fitted to the wall of the current plan.
        const windowFit = new B.TransformNode('white-room-window', scene);
        const windowCentering = new B.TransformNode('white-room-window-origin', scene);
        windowCentering.parent = windowFit;
        for (const root of kit.rootNodes) root.parent = windowCentering;
        const windowMeshes = ['WindowFrame', 'WindowSash'].map(name => pieces.get(name));
        let boundsMin = new B.Vector3(Infinity, Infinity, Infinity);
        let boundsMax = new B.Vector3(-Infinity, -Infinity, -Infinity);
        for (const mesh of windowMeshes) {
            mesh.computeWorldMatrix(true);
            const bounds = mesh.getBoundingInfo().boundingBox;
            boundsMin = B.Vector3.Minimize(boundsMin, bounds.minimumWorld);
            boundsMax = B.Vector3.Maximize(boundsMax, bounds.maximumWorld);
        }
        const frameSize = boundsMax.subtract(boundsMin);
        const frameCenter = boundsMax.add(boundsMin).scale(.5);
        windowCentering.position.set(-frameCenter.x, -boundsMin.y, -frameCenter.z);
        windowFit.setEnabled(false);

        const skirting = material('painted-skirting', '#f0efec', .72);
        const recess = material('ceiling-shadow-gap', '#55524f', .92);
        const cove = material('cove-diffuser', '#fff1d9', .62);
        const washMaterial = new B.StandardMaterial('soft-cove-wall-wash', scene);
        washMaterial.backFaceCulling = false;
        washMaterial.disableLighting = true;
        washMaterial.alphaMode = B.Engine.ALPHA_ADD;
        washMaterial.alpha = 0;
        const coveMeshes = [];

        const edgeSign = Math.sign(points.reduce((area, point, i) => {
            const next = points[(i + 1) % points.length];
            return area + point.x * next.z - next.x * point.z;
        }, 0));
        let windowLight = null;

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
                const mesh = part('white-plaster', along, y, w, h, .16, -.08, wall);
                mesh.receiveShadows = true;
            };
            const mid = length / 2;
            part('skirting', mid, .04, length, .08, .016, .005, skirting);
            part('shadow-gap', mid, height - .023, length, .047, .017, .006, recess);
            coveMeshes.push(part('cove-diffuser', mid, height - .024, length, .013, .016, .019, cove));

            const wash = new B.Mesh('cove-reflected-light', scene);
            const washData = new B.VertexData();
            const stops = [[.028, .75], [.07, .51], [.16, .23], [.34, .065], [.65, 0]];
            washData.positions = stops.flatMap(([depth]) => {
                const left = at(0, height - depth, .002);
                const right = at(length, height - depth, .002);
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

            if (i !== windowIndex || length < 1.8) {
                wallPart(mid, height / 2, length, height);
                return;
            }
            const width = Math.min(1.92, length * .64);
            const bottom = Math.min(.72, height * .26);
            const windowHeight = Math.min(1.62, height - bottom - .5);
            const top = bottom + windowHeight;
            const side = (length - width) / 2;
            wallPart(side / 2, height / 2, side, height);
            wallPart(length - side / 2, height / 2, side, height);
            wallPart(mid, bottom / 2, width, bottom);
            wallPart(mid, (height + top) / 2, width, height - top);
            part('window-sill', mid, bottom + .013, width + .09, .032, .22, -.037, finish);
            windowFit.position.copyFrom(at(mid, bottom, -.073));
            windowFit.rotation.y = angle + (edgeSign > 0 ? 0 : Math.PI);
            windowFit.scaling.set((width + .008) / frameSize.x, windowHeight / frameSize.y, .16 / frameSize.z);
            windowFit.setEnabled(true);
            windowLight = new B.SpotLight('window-daylight', at(mid, bottom + windowHeight * .7, .14),
                new B.Vector3(nx, -.39, nz), Math.PI * .94, 1.1, scene);
            windowLight.diffuse.set(.91, .95, 1);
            windowLight.range = Math.max(8, length * 3);
            windowLight.specular.set(.2, .2, .2);
        });

        const environment = new B.HDRCubeTexture('models/daylight.hdr', scene, 128);
        const sky = scene.createDefaultSkybox(environment, true, 80, .12);

        return {
            ceiling,
            setDaylight(day) {
                if (windowLight) windowLight.intensity = day ? 2.8 : 0;
                scene.environmentIntensity = day ? .16 : .015;
                if (sky) sky.setEnabled(day);
            },
            setContour(active, brightness, color) {
                for (const mesh of coveMeshes) mesh.setEnabled(active && brightness > 0);
                cove.emissiveColor.copyFrom(color);
                cove.emissiveIntensity = brightness * 1.55;
                washMaterial.emissiveColor.copyFrom(color);
                washMaterial.alpha = Math.min(brightness * .55, .9);
            }
        };
    }

    window.buildWhiteRoom = buildWhiteRoom;
})();
