import { copyFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const root=resolve(import.meta.dirname,'..');
const res=resolve(root,'android/app/src/main/res');
// Keep the chosen master unchanged. Android scales it to each launcher density.
await mkdir(resolve(res,'drawable-nodpi'),{recursive:true});
await copyFile(resolve(root,'branding/siha-app-icon.png'),resolve(res,'drawable-nodpi/siha_launcher_art.png'));
const xml='<?xml version="1.0" encoding="utf-8"?>\n';
await mkdir(resolve(res,'mipmap-anydpi'),{recursive:true});
for(const name of ['ic_launcher','ic_launcher_round']){
    await writeFile(resolve(res,`mipmap-anydpi/${name}.xml`),xml+'<bitmap xmlns:android="http://schemas.android.com/apk/res/android" android:src="@drawable/siha_launcher_art" android:gravity="fill" android:filter="true" />\n');
    // These are the obsolete launcher bitmaps, not splash-screen resources.
    for(const density of ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']){
        await rm(resolve(res,`mipmap-${density}/${name}.png`),{force:true});
    }
}
await writeFile(resolve(res,'values/ic_launcher_background.xml'),xml+'<resources><color name="ic_launcher_background">#041126</color></resources>\n');
// 108dp adaptive foreground: 20dp safe margins protect the slanted ceiling under
// circular, rounded-square and other Android launcher masks. No image crop.
await writeFile(resolve(res,'drawable/siha_launcher_foreground.xml'),xml+'<inset xmlns:android="http://schemas.android.com/apk/res/android" android:inset="20dp"><bitmap android:src="@drawable/siha_launcher_art" android:gravity="fill" android:filter="true" /></inset>\n');
for(const name of ['ic_launcher','ic_launcher_round']){
    await writeFile(resolve(res,`mipmap-anydpi-v26/${name}.xml`),xml+'<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ic_launcher_background"/><foreground android:drawable="@drawable/siha_launcher_foreground"/></adaptive-icon>\n');
}
console.log('SIHA selected ceiling icon installed for legacy and adaptive Android launchers');
