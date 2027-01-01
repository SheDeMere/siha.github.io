const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const fields = {enabled: {checked: true}, radius: {value: '25'}, rings: {value: '0'}};
fields.namedItem = name => fields[name];
const form = {elements: fields};
const toasts = [];
let room;
const context = vm.createContext({
    blueprintState: {pxPerMeter: 80},
    activeBlueprintRoom: () => room,
    document: {getElementById: () => form},
    drawBlueprintCanvas: () => {},
    showToast: message => toasts.push(message),
    distToSegment(x, y, ax, ay, bx, by) {
        const dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
        return Math.hypot(x - ax - t * dx, y - ay - t * dy);
    }
});
for (const file of ['sketch-geometry.js', 'sketch-project.js']) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context);
}
const app = fs.readFileSync('app.js', 'utf8');
vm.runInContext(app.slice(app.indexOf('function blueprintLedWallDimensions('), app.indexOf('function isBlueprintLamp(')), context);
const step = vm.runInContext('CeilingStep', context);
const makeRoom = corners => ({items: [], vertices: corners.map(([x, y]) => ({x, y}))});

room = makeRoom([[0,117],[151,0],[333,0],[450,117],[450,417],[0,417]]);
const original = JSON.stringify(room.vertices);
assert.equal(step.geometry(room, {enabled: true, radius: 25}), null);
step.update(form);
const layout = step.geometry(room);
assert.ok(layout?.box.width > 0 && layout.box.length > 0, 'enable on the clipped room');
const {x, y, width, length, axes} = layout.box;
const center = axes.toWorld({x: x + width / 2, y: y + length / 2});
assert.ok(Math.abs(center.x - 450 / 2) < 1e-8, 'equal left and right clearances');
assert.ok(Math.abs(center.y - 417 / 2) < 1e-8, 'equal top and bottom clearances');
const offsets = Object.fromEntries(step.offsets(room, layout).map(offset => [offset.side, offset.distanceCm]));
assert.ok(offsets.left > 0 && offsets.top > 0);
assert.equal(offsets.left, offsets.right, 'matching labels on the horizontal axis');
assert.equal(offsets.top, offsets.bottom, 'matching labels on the vertical axis');
assert.equal(toasts.length, 0);
assert.equal(JSON.stringify(room.vertices), original);
assert.equal(step.to3d(layout, ({x, y}) => [x, y]).frame.length, layout.frame.length);
assert.ok(step.measurements([room]).level > 0);

fields.rings.value = '2';
step.update(form);
assert.equal(step.geometry(room).rings.length, 2, 'add rings to the fitted field');
fields.enabled.checked = false;
step.update(form);
fields.enabled.checked = true;
step.update(form);
assert.equal(step.geometry(room).rings.length, 2, 'restore fitted settings and rings on re-enable');
assert.equal(toasts.length, 0);

room = makeRoom([[0,0],[500,0],[500,120],[120,120],[120,400],[0,400]]);
fields.rings.value = '0';
step.update(form);
assert.ok(step.geometry(room), 'find a position inside a concave room');
assert.equal(toasts.length, 0);

room = makeRoom([[0,0],[450,0],[450,300],[0,300]]);
step.update(form);
assert.equal(room.ceilingStep.width, 0, 'keep the ordinary rectangle defaults');
assert.equal(room.ceilingStep.length, 0);
assert.ok(step.geometry(room));
console.log('PASS: ceiling step placement in clipped, concave and rectangular rooms');
