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

- [x] `AlarmScheduler.rearm(context)` reprograma solo las ocurrencias futuras de `ScheduledAlarms` y elimina las vencidas del mapa.
  - Evidencia: `AlarmScheduler.kt:45-58`: lee el mapa (`ScheduledAlarms.kt:8-11`), filtra `it > System.currentTimeMillis()` (`:47`), borra de las prefs cada clave que no quedó (`:49-51` vía `ScheduledAlarms.remove`, `ScheduledAlarms.kt:20-25`), reprograma cada futura con `schedule` → `setAlarmClock` (`:53-55`, `:60-66`) y reescribe el mapa solo con las futuras (`:57`; `ScheduledAlarms.write` hace `clear()` + `put` de las claves, `ScheduledAlarms.kt:13-18`). `alarmId` sale de `identifier.substringBefore('@')` (`:54`), que coincide con `${alarmId}@${YYYY-MM-DD}` de `alarm.scheduler.ts:7` y no se corta mal porque los ids son base36 sin `@` (`alarm.store.ts:21`). Sin duplicados: las claves del mapa son identificadores únicos y `pendingIntent` reusa el `PendingIntent` por `identifier.hashCode()` con `FLAG_UPDATE_CURRENT` (`:84-89`). Ejecución real en dispositivo: diferida a SPEC 07.
- [x] `AlarmBootReceiver` está registrado con `RECEIVE_BOOT_COMPLETED`, `exported="false"` y filtra `android.intent.action.BOOT_COMPLETED`.
  - Evidencia: `AndroidManifest.xml:2` (`RECEIVE_BOOT_COMPLETED`), `:8-14` (`<receiver android:name=".AlarmBootReceiver" android:exported="false">` con `<action android:name="android.intent.action.BOOT_COMPLETED" />`); el `namespace expo.modules.alarmnative` (`build.gradle:16`) resuelve el `"."`. El filtro en código: `AlarmBootReceiver.kt:9` (`intent.action != Intent.ACTION_BOOT_COMPLETED` → `return`). `exported="false"` no bloquea el broadcast: en `<receiver>` el atributo limita a mensajes del sistema, la misma app o el mismo UID (doc del elemento `<receiver>`, `android:exported`); validación de entrega real en SPEC 07.
- [x] Tras un reinicio, las alarmas futuras se rearman sin abrir la app.
  - Evidencia: `AlarmBootReceiver.kt:9-12` (solo `BOOT_COMPLETED`; `AlarmNotifications.ensureChannel` + `AlarmScheduler.rearm(context)`, sin store de JS ni depender de la UI); `rearm` reprograma con `setAlarmClock` (`AlarmScheduler.kt:62-65`) y ese `PendingIntent` despierta `AlarmReceiver` con la app cerrada (`AlarmReceiver.kt:13-17`). El reinicio en sí solo se puede verificar en el teléfono: diferido a SPEC 07.
- [x] `AlarmPlaybackService` sube `STREAM_ALARM` al máximo al empezar a sonar y restaura el volumen previo al detenerse.
  - Evidencia: `AlarmPlaybackService.kt:98-111`: guarda `originalAlarmVolume` (`:102`, campo en memoria `:40`, no persistido) y llama `setStreamVolume(STREAM_ALARM, getStreamMaxVolume(STREAM_ALARM), 0)` (`:104-110`); `startPlayback` la invoca antes de crear el `MediaPlayer` (`:84`). `:113-119` restaura el valor guardado con el mismo `setStreamVolume` y `originalAlarmVolume = null`; lo llama `onDestroy` (`:72-79`). Segunda llamada no pisa nada: `if (originalAlarmVolume != null) return` (`:99`).
- [x] Si `setStreamVolume` lanza `SecurityException` (DND activo), se ignora y el sonido sigue reproduciéndose.
  - Evidencia: `AlarmPlaybackService.kt:104-110` envuelve el `setStreamVolume` en `runCatching` (atrapa `Throwable`, `SecurityException` incluida) y no corta el flujo: el `MediaPlayer` se crea después, en `:86-95`, sin depender del volumen. La restauración usa el mismo `runCatching` (`:118`). DND real en dispositivo: SPEC 07.
- [x] El módulo expone `isIgnoringBatteryOptimizations`, `openBatteryOptimizationSettings` y `openAutostartSettings`, y `alarm-native.ts` las reexporta.
  - Evidencia: `AlarmNativeModule.kt:62-65` (`isIgnoringBatteryOptimizations` → `PowerManager.isIgnoringBatteryOptimizations(context.packageName)`), `:67-74` (`openBatteryOptimizationSettings`), `:76-88` (`openAutostartSettings`); nombres idénticos en `alarm-native.ts:12-14` (interface) y `:19-23` (wrappers exportados sobre `AlarmNative`).
- [x] `openAutostartSettings` cae en la pantalla de detalles de la app si HyperOS no tiene la activity de autostart.
  - Evidencia: `AlarmNativeModule.kt:76-88`: primer candidato `ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")`, segundo `Settings.ACTION_APPLICATION_DETAILS_SETTINGS` con `package:` (`:85`, `packageUri()` en `:91`); `startFirst` (`:93-98`) recorre la lista con `FLAG_ACTIVITY_NEW_TASK` y `runCatching { context.startActivity(intent) }`, y solo pasa al siguiente si el primero lanza `ActivityNotFoundException`. `openBatteryOptimizationSettings` usa el mismo mecanismo (`:68-73`, con `ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS` de fallback). El intent de HyperOS en el teléfono: SPEC 07.
- [x] `useDeviceSetup` muestra un solo `Alert` por sesión cuando falta la exención de batería, con **Abrir ajustes** y **Ahora no**.
  - Evidencia: `useDeviceSetup.ts:9-22`: `useEffect(..., [])` corre una vez por montaje (y el hook se monta una sola vez, en `_layout.tsx:5,11`), sale sin alertar si `isIgnoringBatteryOptimizations()` es `true` (`:11`) y, si no, `Alert.alert` con `'Ahora no'` (`:17`) y `'Abrir ajustes'` → `openBatteryOptimizationSettings` (`:18`). Sin estado que recuerde el descarte, así que se repite recién en la próxima sesión.
- [x] No se pide `ACCESS_NOTIFICATION_POLICY`, no hay pantallas nuevas ni estado persistido nuevo.
  - Evidencia: `ACCESS_NOTIFICATION_POLICY` no aparece en el repo (grep: solo menciones en los specs); `src/app` sigue con `_layout`, `index`, `alarm` y `+not-found`; el único `SharedPreferences` sigue siendo `alarm-native-scheduled` (`ScheduledAlarms.kt:6`, grep de `getSharedPreferences` solo ahí) y el volumen vive en memoria (`AlarmPlaybackService.kt:40`); sin dependencias nuevas en `package.json:19-60` (no hay `expo-intent-launcher`). Los permisos del módulo son `RECEIVE_BOOT_COMPLETED` y `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` (`AndroidManifest.xml:2-3`; el segundo lo exige la doc de `Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`), ninguno de política de notificaciones.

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
