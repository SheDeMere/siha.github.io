# Архитектурная сцена SIHA

- `white-room.glb` — адаптация **The White Room Cycles** от **Jay-Artist**. [Оригинал](https://blendswap.com/blend/5014), [конвертация ErfanMo77](https://github.com/ErfanMo77/gltf-research-scenes/tree/575161c/scenes/living-room-2), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Из сцены выделены материалы и модель окна. Масштаб окна и контур комнаты подстраиваются под действующий чертёж SIHA. Цвет стен изменён на белый.
- `daylight.hdr` — **Skydome from The Breakfast Room** от **Benedikt Bitterli**, из сцены **The Breakfast Room** от **Wig42**. [Оригинал сцены](https://blendswap.com/blend/13363), [источник HDR](https://github.com/ErfanMo77/gltf-research-scenes/blob/575161c/scenes/breakfast-room/gltf/breakfast_room_environment_LICENSE.txt), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

Чтобы повторить экспорт GLB, поместите `living_room_2_extended.gltf` и `living_room_2.bin` из указанной ревизии в одну папку и запустите `node scripts/prepare-white-room.mjs <папка>`. Оба ресурса копируются в Android через `npm run cap:sync`.
