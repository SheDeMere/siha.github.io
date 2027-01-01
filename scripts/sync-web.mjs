import { cp, mkdir, rm, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const target = resolve(root, 'www');
await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
// Keep the offline portfolio bundled with the Capacitor app.  Without this
// directory the gallery cards render, but every image request fails on Android.
const files = ['index.html', 'app.js', 'cloud.js', 'styles.css', 'sketch-geometry.js', 'sketch-ink.js', 'sketch-project.js', 'sketch.js', 'sketch.css', 'sw.js', 'room3d-power.js', 'room3d-controls.js', 'room3d-controls.css', 'room3d-interior.js', 'textures', 'gallery', 'vendor', 'catalog', 'models'];
for (const file of files) await cp(resolve(root, file), resolve(target, file), { recursive: true });
await mkdir(resolve(target, 'branding'), { recursive: true });
await cp(resolve(root, 'branding/siha-web-icon.png'), resolve(target, 'branding/siha-web-icon.png'));
// The Android app starts with the working calculator, without website promotion.
const htmlPath=resolve(target,'index.html');
let html=await readFile(htmlPath,'utf8');
// Native Android stays economical even with a mouse or keyboard attached.
html=html.replace('class="scroll-smooth"','class="scroll-smooth siha-low-power"');
const removeBlock=(pattern,label)=>{
    if(!pattern.test(html))throw new Error(`Missing Android layout block: ${label}`);
    html=html.replace(pattern,'');
};
removeBlock(/<section class="siha-hero"[\s\S]*?<\/section>/,'hero');
removeBlock(/<div class="text-center max-w-2xl mx-auto mb-12">[\s\S]*?<\/div>\s*<nav class="siha-steps"[\s\S]*?<\/nav>/,'calculator introduction');
removeBlock(/<footer id="contacts"[\s\S]*?<\/footer>/,'footer');
html=html.replace('<a href="#contacts">Контакты</a>','');
html=html.replace('</head>','<style>#calculator{padding-top:20px;padding-bottom:24px}</style>\n</head>');
await writeFile(htmlPath,html,'utf8');
console.log(`SIHA web files copied to ${target}`);

