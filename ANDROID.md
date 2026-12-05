# SIHA для Android

Проект подготовлен для упаковки текущего сайта в Android-приложение через Capacitor.

## Первый запуск

```bash
npm install
npm run sync:web
npx cap add android
npx cap sync android
npx cap open android
```

В Android Studio выберите эмулятор или подключённый телефон и нажмите **Run**.

После изменений сайта используйте:

```bash
npm run cap:sync
```

Веб-версия и Android-приложение используют один исходный код. Нативные функции можно подключать позже через Capacitor-плагины: Bluetooth, push-уведомления, камера, файлы и геолокация.

