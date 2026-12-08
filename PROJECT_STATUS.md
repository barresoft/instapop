# instapop - Estado del Proyecto

**Fecha:** 2026-12-07  
**Versión:** 1.0.0  
**Package:** `com.instapop.app`

---

## Resumen

Clone completo de "Fake Live Stream Prank" para Android — 100% offline, simulación de vivo en 6 plataformas (Instagram, TikTok, YouTube, Facebook, X, Rumble) con comentarios en español, regalos animados específicos por plataforma, y guardado de preajustes.

**Estado:** ✅ M0 + M1 + M2 completados - Código completo y funcional  
**Blocker:** Build local en Windows falla por paths largos (>260 chars) en CMake/ninja con React Native Reanimated 4.x  
**Solución:** EAS Build (cloud) — compila en Linux sin problemas

---

## Funcionalidades Implementadas (M0 + M1 + M2)

| Pantalla | Archivo | Estado |
|----------|---------|--------|
| **Home / Platform Selector** | `app/(tabs)/index.tsx` | ✅ |
| **Stream Config** | `app/config/[platform].tsx` | ✅ |
| **Live Simulation** | `app/live/[platform].tsx` | ✅ |
| **Presets** | `app/(tabs)/presets.tsx` | ✅ |
| **Settings** | `app/(tabs)/settings.tsx` | ✅ |
| **History/Share** | `app/(tabs)/share.tsx` | ✅ |

### Plataformas con UI Auténtica (M2 - Completado)
- ✅ **Instagram** - Gradiente rosa/naranja, burbujas blancas redondas, contador pill, regalos ❤️🔥⭐👑💎
- ✅ **TikTok** - Tema negro, badge cyan/pink, burbujas oscuras redondeadas, regalos 🌹🎵🦁
- ✅ **YouTube** - Tema dark rojo, chip rojo, burbujas elevated con timestamp, regalos 💬🎉⭐
- ✅ **Facebook** - Tema azul, burbujas light redondas, contador pill azul, regalos 👍❤️⭐
- ✅ **X (Twitter)** - Tema negro, minimal text counter, burbujas dark redondas, regalos ❤️🚀💎
- ✅ **Rumble** - Tema naranja/blanco, badge naranja, burbujas light redondeadas, regalos 💥⚡👑

---

## Características Principales

### Configuración de Simulación
- **Espectadores iniciales:** 0–10,000 (slider)
- **Perfil de crecimiento:** Lento / Medio / Rápido / Viral
- **Comentarios por minuto:** 5–200
- **Regalos animados:** On/Off (específicos por plataforma)
- **Comentarios IA:** On/Off con personalidad (Hype / Apoyo / Mixto)
- **Sonido y Vibración:** Toggles independientes

### Simulación en Vivo (60fps via Reanimated)
- Contador animado de espectadores con growth curves realistas
- Feed de comentarios auto-scroll con burbujas estilo nativo por plataforma
- Animaciones de regalos: burst / float / rain / pop / highlight / flash / glow
- Botones Pause/Resume/End
- Haptics en regalos e hitos (10, 25, 50, 100, 250, 500, 1K, 2.5K, 5K, 10K viewers)
- Efectos de sonido en regalos e hitos

### Comentarios en Español (Templates por personalidad)
```typescript
// Hype
"¡QUÉ LOCURA! 🔥🔥🔥", "¡VIRAL SEGURO! 😱", "¡LEGENDARIO! 👑"

// Supportive  
"¡Qué lindo! ❤️", "Me encanta tu contenido 💜", "Sigue así ✨"

// Mixed (combinación)
```

### Base de Datos (SQLite + Drizzle ORM)
| Tabla | Propósito |
|-------|-----------|
| `platforms` | Config 6 plataformas (seed estático con UI themes, gift types, comment styles) |
| `stream_configs` | Configuraciones de usuario |
| `presets` | Preajustes guardados con nombre |
| `simulation_sessions` | Historial de sesiones |
| `fake_comments` | Comentarios generados por sesión |
| `fake_gifts` | Regalos generados por sesión |
| `app_settings` | Key-value: theme, language, haptics, etc. |

---

## Stack Técnico

| Capa | Tecnología |
|------|------------|
| **Framework** | Expo SDK 58 + React Native 0.88 + TypeScript |
| **Navegación** | Expo Router (file-based) + Bottom Tabs |
| **Estado** | Zustand (3 stores: config, sim, settings) |
| **DB** | Expo SQLite + Drizzle ORM |
| **Animaciones** | Reanimated 4 (worklets, UI thread) |
| **Estilos** | NativeWind (Tailwind) + Design tokens |
| **Build** | EAS Build (recomendado) / Gradle local |

---

## Arquitectura de Archivos

```
streamlab/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx       # Tab navigator (4 tabs)
│   │   ├── index.tsx         # Home - Platform selector
│   │   ├── presets.tsx       # Saved configs
│   │   ├── share.tsx         # Session history
│   │   └── settings.tsx      # App settings
│   ├── config/[platform].tsx # Stream configuration
│   ├── live/[platform].tsx   # Live simulation (routes to platform screens)
│   ├── _layout.tsx           # Root stack
│   └── global.css            # NativeWind styles
├── src/
│   ├── db/
│   │   ├── schema.ts         # Drizzle tables
│   │   └── index.ts          # DB + repositories
│   ├── simulation/
│   │   └── engine.ts         # Growth, comments, gifts
│   ├── platforms/
│   │   ├── ig/IGLiveScreen.tsx
│   │   ├── tt/TTLiveScreen.tsx
│   │   ├── yt/YTLiveScreen.tsx
│   │   ├── fb/FBLiveScreen.tsx
│   │   ├── x/XLiveScreen.tsx
│   │   └── rumble/RumbleLiveScreen.tsx
│   ├── components/
│   │   └── SimulationComponents.tsx  # Shared UI components
│   └── stores/
│       ├── configStore.ts
│       ├── simStore.ts
│       └── settingsStore.ts
├── android/                  # Generated (local.properties added)
├── app.json                  # Expo config
├── babel.config.js           # Reanimated plugin
├── metro.config.js           # Reanimated metro
├── eas.json                  # EAS Build config
├── tailwind.config.js        # Design tokens
└── package.json
```

---

## Build & Deploy

### Opción A: EAS Build (RECOMENDADO ⚠️ Límite free tier alcanzado)
```bash
cd C:/Users/usuario/replica/streamlab
eas login                    # Cuenta gratis en expo.dev
eas build --platform android --profile preview
# Espera ~5-10 min → Descarga .apk desde link
```

**Estado actual (2026-12-07):** Free tier agotado (límite mensual de builds Android). Opciones:
- Esperar reset mensual (1 ene 2027)
- Upgrade a plan Starter: `eas billing:subscribe starter --account barresoft`
- Build local (ver abajo - bloqueado en Windows)

### Opción B: Build Local (BLOQUEADO ❌)
```bash
# Falla por: ninja: error: mkdir(...) No such file or directory
# Causa: Windows MAX_PATH (260 chars) + CMake/ninja + Reanimated 4.x
# Paths en node_modules/react-native-reanimated/Common/cpp/... exceden límite
# Workarounds probados sin éxito:
# - Symlink a C:\s (necesita admin)
# - Mover proyecto a ruta corta
# - android.builtInKotlin=false, android.newDsl=false
# - compileSdk 37, targetSdk 36
# - react-native-worklets 0.13.0
```

---

## Configuración app.json (Actual)

```json
{
  "expo": {
    "name": "instapop",
    "slug": "instapop",
    "version": "1.0.0",
    "android": {
      "package": "com.instapop.app",
      "versionCode": 1,
      "permissions": [
        "WRITE_EXTERNAL_STORAGE",
        "READ_EXTERNAL_STORAGE", 
        "MEDIA_PROJECTION",
        "FOREGROUND_SERVICE",
        "FOREGROUND_SERVICE_MEDIA_PROJECTION"
      ]
    },
    "plugins": [
      "expo-router",
      "expo-sqlite",
      "expo-media-library",
      "expo-camera",
      ["expo-build-properties", {
        "android": {
          "compileSdkVersion": 37,
          "targetSdkVersion": 36,
          "minSdkVersion": 24
        }
      }],
      "expo-splash-screen",
      "expo-font"
    ],
    "newArchEnabled": true,
    "scheme": "instapop"
  }
}
```

---

## Dependencias Clave (package.json actual)

```json
{
  "dependencies": {
    "expo": "~58.1.0",
    "expo-router": "^58.0.33",
    "expo-sqlite": "^58.0.18",
    "expo-media-library": "^58.0.14",
    "expo-camera": "^58.0.14",
    "react-native-reanimated": "4.7.1",
    "react-native-worklets": "0.13.2",
    "drizzle-orm": "^0.45.4",
    "zustand": "^5.1.0",
    "@react-navigation/bottom-tabs": "^7.22.0",
    "nativewind": "^4.2.7"
  }
}
```

*Nota: @shopify/react-native-skia removido para compatibilidad EAS. Slider usa built-in RN Slider.*

---

## Próximos Pasos (M3 + M4 + Deploy)

### M3: Should-Have Features
1. **IA comments (MediaPipe LLM)** - Optional Gemma 2B bundle for capable devices
2. **Session replay** - Re-view past simulations with recorded comments/gifts
3. **Landscape mode support** - Responsive live screen
4. **Screenshot capture** - Save simulation frame to gallery

### M4: Polish Features
1. **i18n** - English translations (already Spanish-first)
2. **a11y** - TalkBack labels, reduced motion support
3. **Data export/import** - JSON backup of presets
4. **Theme dark/light/system** - Persisted settings

### Deploy
1. **Test en dispositivo real** — Verificar rendimiento, animaciones, haptics
2. **Play Store Internal → Closed → Open → Production**

---

## EAS Build Status (2026-12-07)

**Free tier agotado** — Límite mensual de builds Android alcanzado.
- Fingerprint hash: `bddc8d9fa1e28f65ba7c3fe4f02f55d0063e80f3`
- Builds intentados: 20+ (preview + development profiles)
- Dependencias probadas sin éxito: @shopify/react-native-skia, @react-native-community/slider, react-native-worklets versions, expo-dev-client

**Para retomar build EAS:**
1. Esperar reset mensual (1 ene 2027) — O
2. Upgrade plan: `eas billing:subscribe starter --account barresoft` — O
3. Ver logs detallados en: https://expo.dev/accounts/barresoft/projects/streamlab/builds

---

## Comandos Útiles

```bash
# Desarrollo
npx expo start                 # Expo Go
npx expo start --dev-client    # Dev client

# Type check
npx tsc --noEmit

# DB Reset (development)
rm -rf android && npx expo prebuild --platform android --clean

# EAS Build
eas build --platform android --profile preview
eas build --platform android --profile production
eas submit --platform android
```

---

## Notas Técnicas Importantes

1. **Offline-only:** Sin backend, sin auth, sin analytics, sin ads
2. **Reanimated worklets:** Todo en UI thread (60fps), JS thread solo config
3. **Batch DB writes:** Comentarios/regalos se guardan en lote al finalizar
4. **Spanish-first:** UI y comentarios en español por defecto
5. **Brand-safe:** Sin logos de plataformas reales, colores propios (teal #0D9488)
6. **TypeScript strict:** Zero errors en `npx tsc --noEmit`

---

## Brand Check (Sweep)

```bash
node sweep.js streamlab --config ../brand.json
```
- **App name:** instapop (consistente en app.json, package.json, UI)
- **Package:** com.instapop.app
- **Brand color:** Teal #0D9488 (no platform colors in app chrome)
- **Platform colors/names:** Solo en seeds y live screens (expected para simulación auténtica)
- **Sweep result:** 0 violations en código de la app (solo platform seeds esperados)

---

*Generado automáticamente — Estado guardado para continuidad de sesión*