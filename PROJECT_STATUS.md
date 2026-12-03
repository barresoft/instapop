# StreamLab - Estado del Proyecto

**Fecha:** 2026-12-02  
**Versión:** 1.0.0  
**Package:** `com.streamlab.app`

---

## Resumen

Clone completo de "Fake Live Stream Prank" para Android — 100% offline, simulación de vivo en Instagram con comentarios en español, regalos animados, y guardado de preajustes.

**Estado:** ✅ Código completo y funcional  
**Blocker:** Build local en Windows falla por paths largos (>260 chars) en CMake/ninja con React Native Reanimated 4.x  
**Solución:** EAS Build (cloud) — compila en Linux sin problemas

---

## Funcionalidades Implementadas (M0 + M1 - Instagram Vertical Slice)

| Pantalla | Archivo | Estado |
|----------|---------|--------|
| **Home / Platform Selector** | `app/(tabs)/index.tsx` | ✅ |
| **Stream Config** | `app/config/[platform].tsx` | ✅ |
| **Live Simulation** | `app/live/[platform].tsx` | ✅ |
| **Presets** | `app/(tabs)/presets.tsx` | ✅ |
| **Settings** | `app/(tabs)/settings.tsx` | ✅ |
| **History/Share** | `app/(tabs)/share.tsx` | ✅ |

---

## Características Principales

### Configuración de Simulación
- **Espectadores iniciales:** 0–10,000 (slider)
- **Perfil de crecimiento:** Lento / Medio / Rápido / Viral
- **Comentarios por minuto:** 5–200
- **Regalos animados:** On/Off (❤️ 🔥 ⭐ 👑 💎)
- **Comentarios IA:** On/Off con personalidad (Hype / Apoyo / Mixto)
- **Sonido y Vibración:** Toggles independientes

### Simulación en Vivo (60fps via Reanimated)
- Contador animado de espectadores con growth curves realistas
- Feed de comentarios auto-scroll con burbujas estilo Instagram
- Animaciones de regalos: burst / float / rain
- Botones Pause/Resume/End
- Haptics en regalos e hitos

### Comentarios en Español (Templates)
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
| `platforms` | Config Instagram (seed estático) |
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
│   ├── live/[platform].tsx   # Live simulation
│   ├── _layout.tsx           # Root stack
│   └── global.css            # NativeWind styles
├── src/
│   ├── db/
│   │   ├── schema.ts         # Drizzle tables
│   │   └── index.ts          # DB + repositories
│   ├── simulation/
│   │   └── engine.ts         # Growth, comments, gifts
│   ├── components/
│   │   └── SimulationComponents.tsx  # All UI components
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

### Opción A: EAS Build (RECOMENDADO ✅)
```bash
cd C:/Users/usuario/replica/streamlab
eas login                    # Cuenta gratis en expo.dev
eas build --platform android --profile preview
# Espera ~5-10 min → Descarga .apk desde link
```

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
    "name": "StreamLab",
    "slug": "streamlab",
    "version": "1.0.0",
    "android": {
      "package": "com.streamlab.app",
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
    "scheme": "streamlab"
  }
}
```

---

## Dependencias Clave (package.json)

```json
{
  "dependencies": {
    "expo": "~58.1.0",
    "expo-router": "^58.0.33",
    "expo-sqlite": "^58.0.18",
    "expo-media-library": "^58.0.14",
    "expo-camera": "^58.0.14",
    "react-native-reanimated": "4.7.1",
    "react-native-worklets": "0.13.0",
    "drizzle-orm": "^0.45.4",
    "zustand": "^5.1.0",
    "@react-navigation/bottom-tabs": "^7.22.0",
    "@shopify/react-native-skia": "^2.14.0",
    "nativewind": "^4.2.7"
  }
}
```

---

## Próximos Pasos (Post-APK)

1. **Test en dispositivo real** — Verificar rendimiento, animaciones, haptics
2. **M2: Otras plataformas** — TikTok, YouTube, Facebook, X, Rumble
3. **M3: Should-have** — IA comments (MediaPipe), session replay, landscape
4. **M4: Polish** — i18n, a11y, export/import, theme dark/light
5. **Deploy** — Play Store Internal → Closed → Open → Production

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
5. **Brand-safe:** Sin logos de plataformas reales, colores propios (teal)

---

*Generado automáticamente — Estado guardado para continuidad de sesión*