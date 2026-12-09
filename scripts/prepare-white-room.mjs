import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Input: Living Room 2 extended glTF and BIN from the revision in models/README.md.
// Keep the detailed window and reusable finish materials. The furnishing meshes
// and their textures never enter the distributed GLB.
const sourceDirectory = resolve(process.argv[2] || '.');
const source = JSON.parse(await readFile(resolve(sourceDirectory, 'living_room_2_extended.gltf'), 'utf8'));
const binary = await readFile(resolve(sourceDirectory, 'living_room_2.bin'));
if (binary.length !== source.buffers[0].byteLength) throw new Error('Incomplete Living Room 2 BIN');

const output = {
    asset: { version: '2.0', generator: 'SIHA White Room conversion' },
    scene: 0,
    scenes: [{ nodes: [0, 1, 2, 3, 4] }],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [],
    images: [],
    samplers: source.samplers,
    accessors: [],
    bufferViews: [],
    buffers: [{ byteLength: 0 }],
    extensionsUsed: ['KHR_materials_clearcoat', 'KHR_materials_specular']
};
const bufferParts = [];
const maps = { materials: new Map(), textures: new Map(), images: new Map(), accessors: new Map(), bufferViews: new Map() };

function copy(kind, index, transform) {
    const mapping = maps[kind];
    if (mapping.has(index)) return mapping.get(index);
    const value = transform(structuredClone(source[kind][index]));
    const newIndex = output[kind].push(value) - 1;
    mapping.set(index, newIndex);
    return newIndex;
}
function bufferView(index) {
    return copy('bufferViews', index, view => {
        const first = view.byteOffset || 0;
        const bytes = binary.subarray(first, first + view.byteLength);
        if (bytes.length !== view.byteLength) throw new Error('Invalid buffer view');
        view.byteOffset = output.buffers[0].byteLength;
        const padding = (4 - bytes.length % 4) % 4;
        bufferParts.push(bytes, Buffer.alloc(padding));
        output.buffers[0].byteLength += bytes.length + padding;
        return view;
    });
}
const accessor = index => copy('accessors', index, value => {
    value.bufferView = bufferView(value.bufferView);
    return value;
});
const image = index => copy('images', index, value => {
    value.bufferView = bufferView(value.bufferView);
    return value;
});
const texture = index => copy('textures', index, value => {
    value.source = image(value.source);
    return value;
});
const material = index => copy('materials', index, value => {
    delete value.extras;
    const pbr = value.pbrMetallicRoughness;
    if (pbr.baseColorTexture) pbr.baseColorTexture.index = texture(pbr.baseColorTexture.index);
    if (value.name === 'Walls') pbr.baseColorFactor = [1, 1, 1, 1];
    return value;
});

for (const [originalName, name] of [
    ['121_Walls', 'CeilingFinish'],
    ['122_Floor', 'OakFloor'],
    ['125_Walls', 'WhiteWalls'],
    ['130_WhitePaint', 'WindowSash'],
    ['131_WhitePaint', 'WindowFrame']
]) {
    const original = source.nodes.find(node => node.name === originalName);
    const mesh = structuredClone(source.meshes[original.mesh]);
    delete mesh.extras;
    mesh.name = name;
    for (const primitive of mesh.primitives) {
        delete primitive.extras;
        primitive.indices = accessor(primitive.indices);
        primitive.material = material(primitive.material);
        for (const key of Object.keys(primitive.attributes)) {
            primitive.attributes[key] = accessor(primitive.attributes[key]);
        }
    }
    output.nodes.push({ name, mesh: output.meshes.push(mesh) - 1 });
}

const json = Buffer.from(JSON.stringify(output));
const jsonChunk = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20);
json.copy(jsonChunk);
const bin = Buffer.concat(bufferParts);
const header = Buffer.alloc(12);
header.write('glTF');
header.writeUInt32LE(2, 4);
header.writeUInt32LE(28 + jsonChunk.length + bin.length, 8);
function chunkHeader(length, type) {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(length, 0);
    header.write(type, 4);
    return header;
}
await writeFile(new URL('../models/white-room.glb', import.meta.url), Buffer.concat([
    header, chunkHeader(jsonChunk.length, 'JSON'), jsonChunk, chunkHeader(bin.length, 'BIN\0'), bin
]));
