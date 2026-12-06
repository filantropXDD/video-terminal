<div align="center">

<img src="assets/icon.png" alt="Video Terminal Icon" width="150" height="150" style="border-radius: 24px;" />

# `> VIDEO TERMINAL_`

**Преобразование любых видео в матричную ASCII / Unicode-графику в реальном времени.**

[![Platform](https://img.shields.io/badge/Platform-Android%20APK%20%7C%20Web-22FF33?style=for-the-badge&logo=android&logoColor=000000&labelColor=060B07)](../../releases)
[![Shader](https://img.shields.io/badge/Engine-WebGL2%20GLSL%20300%20es-174D23?style=for-the-badge&labelColor=060B07&color=22FF33)](src/gl/AsciiWebGLRenderer.ts)
[![Capacitor](https://img.shields.io/badge/Capacitor-Android%20Build-0B4F1A?style=for-the-badge&logo=capacitor&logoColor=22FF33&labelColor=060B07)](capacitor.config.ts)
[![Telegram](https://img.shields.io/badge/Telegram-@rvxvw-22FF33?style=for-the-badge&logo=telegram&logoColor=000000&labelColor=060B07)](https://t.me/rvxvw)

</div>

---

## Возможности

- **Матричный GPU-рендеринг в реальном времени** — кастомный фрагментный шейдер WebGL2 (`#version 300 es`) с динамическим текстурным атласом и поддержкой любых Unicode-символов, включая `√`, блочные символы `░ ▒ ▓ █` и классическую матричную палитру ` .,:_-=+*/\√%#&@$`.
- **4 встроенных пресета стиля:**
  - `Hacker` — чисто чёрный фон `#000000`, тёмно-зелёные тени `#0B4F1A` и неоново-зелёные блики `#22FF33`.
  - `Crimson` — бордовые тени `#590016` и алые блики `#FF1A3C`.
  - `Sky` — глубокие синие тени `#003870` и небесно-голубые блики `#38BDF8`.
  - `Default` — монохромные градации от `#4A4A4A` до `#FFFFFF`.
- **Гибкие настройки цвета и тонов:**
  - Отдельные модальные редакторы для бликов (**Highlights**), теней (**Shadows**) и фона (**Background**) с HEX-вводом, палитрой и RGB-слайдерами.
  - Редактор **Символы и тени** — прямая строка палитры и визуальная разбивка по 6 зонам яркости (от глубоких теней до ярких бликов).
- **Параметры кадра:** размер сетки/символов, яркость, контраст, гамма, порог чёрного (**Black Cutoff**), инверсия, режим окраски (градиент по теням или однотонный), терминальное свечение (**Glow**) и кнопка **`Reset`**.
- **Смена темы интерфейса:** переключение темы самого приложения (`Hacker`, `Crimson`, `Sky`, `Default`) и режим синхронизации цвета UI с выбранным видео-пресетом.
- **Экспорт готового видео:** сохранение обработанного ролика с исходными пропорциями, опцией удаления аудиодорожки («Без звука»), прогресс-баром, предпросмотром, скачиванием и кнопкой «Поделиться».

---

## Скачать APK

Готовые подписанные `.apk` файлы для Android автоматически собираются при каждом релизе в разделе **Releases**:

> [**Скачать последнюю сборку VideoTerminal.apk в GitHub Releases →**](../../releases/latest)

1. Перейдите на страницу [**Releases**](../../releases).
2. Скачайте файл `VideoTerminal-*.apk` из последнего релиза.
3. Откройте `.apk` на Android-устройстве (при необходимости разрешите установку из неизвестных источников).

---

## Сборка и стек

- **Frontend & UI:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Графика и видео:** WebGL2 (`GLSL #version 300 es`), динамический 2D Canvas Glyph Atlas (`JetBrains Mono`), `MediaRecorder` + Web Audio API
- **Android-оболочка:** Capacitor 9 (`@capacitor/core`, `@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`, `@capacitor/assets`)

### Автоматическая сборка APK через GitHub Actions

В репозитории настроен workflow [`.github/workflows/android-release.yml`](.github/workflows/android-release.yml):
- Запускается при публикации нового релиза (`release: published`), при `push` в `main` и вручную (`workflow_dispatch`).
- Генерирует Android-проект через `npx cap add android`, обновляет `AndroidManifest.xml`, генерирует адаптивные и обычные иконки лаунчера из `assets/icon.png` (или конвертирует `assets/icon.svg` при отсутствии PNG).
- Собирает release APK через Gradle, выравнивает (`zipalign`) и подписывает (`apksigner` — через секреты `KEYSTORE_BASE64` или временным релизным ключом), после чего загружает файл в Artifacts и прикрепляет к релизу GitHub.

### Локальный запуск для разработки

```bash
npm install
npm run dev
```

Для сборки веб-бандла и синхронизации с Android:

```bash
npm run cap:sync
npm run cap:assets
```

---

## Credits

- Автор: [**rvxvw**](https://t.me/rvxvw) (Telegram)
- Создано при поддержке **Gemini 4 Hydrogen**
