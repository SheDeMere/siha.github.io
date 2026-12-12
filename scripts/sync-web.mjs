import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const target = resolve(root, 'www');
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
// Keep the offline portfolio bundled with the Capacitor app.  Without this
// directory the gallery cards render, but every image request fails on Android.
const files = ['index.html', 'app.js', 'cloud.js', 'styles.css', 'sw.js', 'room3d-power.js', 'room3d-controls.js', 'room3d-controls.css', 'room3d-interior.js', 'textures', 'gallery', 'vendor', 'catalog', 'models'];
for (const file of files) await cp(resolve(root, file), resolve(target, file), { recursive: true });
console.log(`SIHA web files copied to ${target}`);

