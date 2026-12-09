# SPEC 06 — Sobrevivir al reinicio, batería/autostart y volumen máximo

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03
> **Fecha:** 2026-12-09
> **Objetivo:** Que una alarma programada sobreviva al reinicio del teléfono, avise si le falta exención de batería/autostart y suene al volumen máximo.

## Scope

**In:**

- `AlarmBootReceiver` en el módulo nativo: al recibir `BOOT_COMPLETED` rearma las ocurrencias futuras guardadas en `ScheduledAlarms` y descarta las vencidas.
- `RECEIVE_BOOT_COMPLETED` y el `<receiver>` en el manifest del módulo.
- `AlarmScheduler.rearm(context)` reutilizable por el boot receiver.
- Volumen: el `AlarmPlaybackService` sube `STREAM_ALARM` al máximo al arrancar y lo restaura al detenerse.
- API nativa de setup: `isIgnoringBatteryOptimizations()`, `openBatteryOptimizationSettings()`, `openAutostartSettings()`.
- Hook `useDeviceSetup` montado en `src/app/_layout.tsx`: si falta la exención de batería, un `Alert` con **Abrir ajustes** / **Ahora no**, una sola vez por sesión.
- El intent de autostart de HyperOS es best-effort, con fallback a la pantalla de detalles de la app.

**Out of scope (para specs futuros):**

- Pedir acceso a la política de notificaciones (No Molestar) y forzar volumen con DND activo.
- Pantalla de ajustes con checklist de setup (SPEC 07).
- Vibración, sonidos propios, control de volumen desde la app.
- Reagendar tras cambio de zona horaria o de hora manual.
- `LOCKED_BOOT_COMPLETED` y arranque en modo Direct Boot.
- Gestión de alarmas (listar, crear, editar) e instalación en el dispositivo.

## Data model

Este spec **no agrega estado persistido**. Reutiliza:

- `ScheduledAlarms` (SharedPreferences `alarm-native-scheduled`): `identifier → triggerAtMs`, ya escrito por `AlarmScheduler.sync`.
- El `AlarmPlaybackService` y la notificación de SPEC 03.

Superficie nueva del módulo nativo y su bridge:

```ts
// src/modules/alarm/alarm-native.ts
interface AlarmNativeModule {
  // ...lo de SPEC 02/03/04
  isIgnoringBatteryOptimizations: () => boolean;
  openBatteryOptimizationSettings: () => void;
  openAutostartSettings: () => void;
}

export const isIgnoringBatteryOptimizations: () => boolean;
export const openBatteryOptimizationSettings: () => void;
export const openAutostartSettings: () => void;
```

Convenciones:

- El boot receiver **no** conoce el store de JS: rearma desde `ScheduledAlarms`, que ya refleja `lastApprovedOn` de SPEC 05.
- Se descartan las ocurrencias con `triggerAtMs <= now` antes de reprogramar; así un reinicio a las 10:00 no dispara la alarma de las 07:00.
- El volumen original se guarda en memoria del service y se restaura en `onDestroy`, nunca se persiste.

## Implementation plan

1. Agregar `AlarmScheduler.rearm(context)`: lee `ScheduledAlarms`, filtra futuras, reprograma cada una con `setAlarmClock()` y reescribe el mapa sin las vencidas. Verificación: `pnpm check`.
2. Crear `AlarmBootReceiver.kt` que llama `rearm(context)` en `ACTION_BOOT_COMPLETED`; agregarlo al `AndroidManifest.xml` del módulo con `android:exported="false"` y el intent-filter, más `<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />`. Verificación: compilar el módulo en SPEC 07.
3. En `AlarmPlaybackService`, guardar `originalAlarmVolume` al arrancar, subir `STREAM_ALARM` a `getStreamMaxVolume(STREAM_ALARM)` con `setStreamVolume(..., 0)` dentro de `try/catch (SecurityException)`, y restaurar en `onDestroy`. Verificación: `pnpm check`.
4. Agregar al `AlarmNativeModule` las tres funciones: `isIgnoringBatteryOptimizations` con `PowerManager.isIgnoringBatteryOptimizations(packageName)`, `openBatteryOptimizationSettings` con `Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` + `package:`, y `openAutostartSettings` con el componente de HyperOS y fallback a `ACTION_APPLICATION_DETAILS_SETTINGS` (todo en `try/catch`). Verificación: `pnpm check`.
5. Exponer las tres en `alarm-native.ts` y crear `src/modules/alarm/hooks/useDeviceSetup.ts`: al montar, si `!isIgnoringBatteryOptimizations()`, un `Alert` con **Abrir ajustes** (abre la pantalla de batería) y **Ahora no**. Montarlo en `src/app/_layout.tsx`. Verificación: `pnpm check` y dispositivo en SPEC 07.

## Acceptance criteria

- [ ] `AlarmScheduler.rearm(context)` reprograma solo las ocurrencias futuras de `ScheduledAlarms` y elimina las vencidas del mapa.
- [ ] `AlarmBootReceiver` está registrado con `RECEIVE_BOOT_COMPLETED`, `exported="false"` y filtra `android.intent.action.BOOT_COMPLETED`.
- [ ] Tras un reinicio, las alarmas futuras se rearman sin abrir la app.
- [ ] `AlarmPlaybackService` sube `STREAM_ALARM` al máximo al empezar a sonar y restaura el volumen previo al detenerse.
- [ ] Si `setStreamVolume` lanza `SecurityException` (DND activo), se ignora y el sonido sigue reproduciéndose.
- [ ] El módulo expone `isIgnoringBatteryOptimizations`, `openBatteryOptimizationSettings` y `openAutostartSettings`, y `alarm-native.ts` las reexporta.
- [ ] `openAutostartSettings` cae en la pantalla de detalles de la app si HyperOS no tiene la activity de autostart.
- [ ] `useDeviceSetup` muestra un solo `Alert` por sesión cuando falta la exención de batería, con **Abrir ajustes** y **Ahora no**.
- [ ] No se pide `ACCESS_NOTIFICATION_POLICY`, no hay pantallas nuevas ni estado persistido nuevo.

Validación diferida a SPEC 07: `pnpm check`, compilación del módulo (prebuild + gradle) y comportamiento real tras reinicio, con batería restringida y en silencio.

## Decisions

- **Sí:** `AlarmBootReceiver` nativo. `setAlarmClock()` no sobrevive al reinicio (Android cancela todas las alarmas al apagar) y depender de que el usuario abra la app deja la alarma muerta. El módulo ya tiene el mapa persistido, así que rearmar no necesita el store de JS.
- **Sí:** `BOOT_COMPLETED` y no `LOCKED_BOOT_COMPLETED`. Las prefs viven en almacenamiento credential-protected; con Direct Boot no están disponibles, y el usuario igual desbloquea antes de la alarma.
- **Sí:** descartar ocurrencias vencidas en `rearm`. Sin eso, un reinicio posterior a la hora programada dispararía alarmas viejas al arrancar.
- **Sí:** subir `STREAM_ALARM` al máximo y restaurar el valor previo. `product.md` pide sonido 100%; el volumen del stream es lo único que lo garantiza cuando el usuario lo dejó bajo.
- **Sí:** `try/catch (SecurityException)` en el volumen. Sin acceso a política de notificaciones, `setStreamVolume` puede fallar si el cambio altera DND; el sonido tiene que seguir igual.
- **No:** pedir `ACCESS_NOTIFICATION_POLICY`. Aprobaron no tocar DND; `setAlarmClock` ya evade Doze y `USAGE_ALARM` suena en No Molestar salvo silencio total. Se valida en dispositivo.
- **Sí:** intent de batería y de autostart desde el módulo. No hace falta `expo-intent-launcher`: son dos `startActivity` y el módulo ya existe.
- **Sí:** `Alert` en vez de pantalla de setup. Una ruta nueva con checklist es UI, y la UI es SPEC 07.
- **No:** persistir el volumen ni el estado del setup. El volumen se guarda en memoria del service; el `Alert` se repite en la próxima sesión, que es lo que se quiere mientras falte la exención.

## Risks

- **El intent de autostart de HyperOS cambia entre versiones de MIUI/HyperOS.** Mitigación: `try/catch` con fallback a `ACTION_APPLICATION_DETAILS_SETTINGS`, siempre abre algo.
- **`onDestroy` no se llama si el sistema mata el service.** Mitigación: el volumen queda en máximo hasta que se restaure; se acepta porque el objetivo del producto es sonar fuerte, y una restauración pendiente es preferible a una alarma muda.
- **Sin exención de batería, HyperOS mata la app y no suena nada.** Mitigación: el `Alert` de setup y el boot receiver; la prueba real es en SPEC 07.
- **El usuario reinicia y la alarma de hoy ya fue aprobada.** Mitigación: `cancelToday` y `syncAlarms` de SPEC 05 ya quitaron esas entradas de `ScheduledAlarms`, que es lo que lee `rearm`.
- **`isIgnoringBatteryOptimizations` puede devolver `true` con restricciones OEM adicionales activas.** Mitigación: el `Alert` es una guía, no una garantía; se documenta en la prueba de dispositivo.

## What is **not** in this spec

- No Molestar: pedir acceso o forzar volumen con DND activo.
- Pantalla de setup o de ajustes (SPEC 07).
- Vibración, sonidos propios, control de volumen desde la app.
- Reagendar por cambio de hora o de zona horaria.
- Instalación y prueba en el dispositivo.
