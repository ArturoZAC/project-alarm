# SPEC 03 — Disparo nativo con pantalla completa y sonido de alarma

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-09
> **Objetivo:** Que la alarma despierte el teléfono con pantalla completa y sonido de alarma en bucle hasta tocar "Apagar", mediante un módulo nativo local.

## Scope

**In:**

- Módulo nativo local Expo (`modules/alarm-native`, Kotlin) autolinkado por prebuild.
- Programación nativa con `AlarmManager.setAlarmClock()` por ocurrencia (reemplaza el disparo de `expo-notifications`).
- `BroadcastReceiver` que al dispararse arranca un foreground service `mediaPlayback`.
- Sonido en bucle con `MediaPlayer` usando el stream `USAGE_ALARM` y el tono de alarma del sistema.
- Notificación `CATEGORY_ALARM` con `fullScreenIntent` que abre `MainActivity` con deep link `project-alarm://alarm?id=...`.
- Canal `alarms` con `AudioAttributes USAGE_ALARM`, importancia alta y sonido por defecto del sistema.
- Pantalla mínima `src/app/alarm.tsx`: hora de la alarma y botón **Apagar** que detiene el sonido y la notificación.
- Config plugin mínimo que agrega `showWhenLocked` y `turnScreenOn` a `MainActivity`.
- Permisos en `app.json`: `USE_FULL_SCREEN_INTENT`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `WAKE_LOCK`.
- `src/modules/alarm/alarm.scheduler.ts` pasa a ser un wrapper delgado del módulo nativo; `getOccurrences` no cambia.

**Out of scope (para specs futuros):**

- Motor del reto, aprobación y cancelación de la cadena al aprobar (SPEC 05).
- Reagendado tras reiniciar el teléfono (`BOOT_COMPLETED`) y setup de batería/autostart (SPEC 06).
- Bypass de No Molestar (`setBypassDnd`) y acceso a política de notificaciones (SPEC 06).
- Sonidos propios, vibración personalizada, volumen, snooze, rayos/efectos visuales.
- Pantallas de gestión de alarmas (SPEC 07).
- Instalación y build en el dispositivo (SPEC 07).

## Data model

No se persiste estado nuevo en TS: el módulo nativo es efímero (PendingIntents y servicio) y las alarmas siguen en `useAlarmStore`.

Contrato TS del módulo (bridge en `src/modules/alarm/alarm-native.ts`, tipo en `src/modules/alarm/interfaces/alarm.interface.ts`):

```ts
export interface NativeOccurrence {
  identifier: string; // `${alarmId}@YYYY-MM-DD` local, igual que SPEC 02
  alarmId: string;
  triggerAtMs: number; // epoch ms de la ocurrencia
}

// Superficie expuesta por modules/alarm-native
export const scheduleOccurrences: (occurrences: NativeOccurrence[]) => Promise<void>;
export const cancelOccurrences: (identifiers: string[]) => Promise<void>;
export const cancelTodayOccurrences: () => Promise<void>;
export const cancelAllOccurrences: () => Promise<void>;
export const stopAlarm: () => void;
```

Convenciones:

- `identifier` es la única clave: reprogramar reemplaza el `PendingIntent` (mismo `requestCode` derivado del hash).
- El nativo no conoce `daysOfWeek` ni reglas de dominio: recibe ocurrencias concretas ya calculadas en TS.
- `stopAlarm()` corta el servicio y la notificación; **no** cancela las demás ocurrencias (eso es SPEC 05).

## Implementation plan

1. Crear `modules/alarm-native` con `expo-module.config.json`, `android/build.gradle` y un `AlarmNativeModule` (Kotlin) que expone `stopAlarm()` vacío. Verificación: `pnpm check` y que el módulo compile en el próximo prebuild.
2. Implementar en Kotlin el canal `alarms` (`AudioAttributes USAGE_ALARM`, importancia alta, sonido por defecto del sistema).
3. Implementar `AlarmPlaybackService` (foreground service tipo `mediaPlayback`): `MediaPlayer` en loop con el tono de alarma del sistema, wake lock, `setShowWhenLocked`/`turnScreenOn` en la notificación, y `stopForeground`. Verificación: `pnpm check`.
4. Implementar `AlarmReceiver` + notificación `CATEGORY_ALARM` con `fullScreenIntent` a `MainActivity` y deep link `project-alarm://alarm?id=<alarmId>`.
5. Implementar `scheduleOccurrences`, `cancelOccurrences`, `cancelTodayOccurrences` y `cancelAllOccurrences` con `AlarmManager.setAlarmClock()` y `PendingIntent` con `FLAG_UPDATE_CURRENT`.
6. Reemplazar el agendado de `alarm.scheduler.ts`: `syncAlarms` calcula occurrencias con `getOccurrences` y delega en el módulo; `cancelToday`/`cancelAllAlarms` delegan; quitar `ensureAlarmChannel` y el scheduling de `expo-notifications`. Verificación: `pnpm check`.
7. Crear config plugin mínimo que agrega `showWhenLocked`/`turnScreenOn` a `MainActivity` y los permisos nuevos en `app.json`.
8. Crear `src/app/alarm.tsx`: lee `id` de params, muestra la hora y un botón **Apagar** que llama `stopAlarm()` y vuelve atrás.
9. Ajustar `useAlarmScheduler.ts`: conserva el permiso de notificaciones y el `setNotificationHandler`, y re-sincroniza con el scheduler nativo. Verificación: `pnpm check`.

## Acceptance criteria

- [ ] `pnpm check` pasa sin errores.
- [ ] `modules/alarm-native` existe con `expo-module.config.json` y compila, sin editar `android/`.
- [ ] `app.json` declara `USE_FULL_SCREEN_INTENT`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK` y `WAKE_LOCK`.
- [ ] El config plugin agrega `showWhenLocked` y `turnScreenOn` a `MainActivity`.
- [ ] El canal `alarms` se crea con `AudioAttributes USAGE_ALARM`, importancia alta y sonido por defecto del sistema.
- [ ] `scheduleOccurrences` programa con `AlarmManager.setAlarmClock()` y un `PendingIntent` por `identifier`, sin duplicar al reprogramar.
- [ ] Al dispararse, el receiver arranca el foreground service y el `MediaPlayer` reprodduce en loop el tono de alarma del sistema.
- [ ] La notificación es `CATEGORY_ALARM`, `ongoing`, con `fullScreenIntent` al deep link `project-alarm://alarm?id=<alarmId>`.
- [ ] `alarm.scheduler.ts` ya no crea canal ni programa con `expo-notifications`; delega en el módulo nativo.
- [ ] `getOccurrences` conserva el comportamiento de SPEC 02 (7 días, futuras, días, hora/minuto).
- [ ] `stopAlarm()` detiene el servicio, el sonido y la notificación.
- [ ] `src/app/alarm.tsx` muestra la hora y el botón **Apagar** llama a `stopAlarm()`.
- [ ] `cancelTodayOccurrences` y `cancelAllOccurrences` delegan al nativo y conservan la semántica de SPEC 02.
- [ ] No se agrega el reto, el boot receiver ni setup de batería.
- [ ] En dispositivo (validado en SPEC 07): con el teléfono bloqueado y en silencio, la alarma abre pantalla completa y suena en bucle hasta tocar Apagar.

## Decisions

- **Sí:** módulo local Expo en `modules/alarm-native` (autolinking). Versionado, no toca `android/` y es el camino documentado por Expo.
- **No:** editar `android/` a mano. Se regenera en cada prebuild (README).
- **Sí:** Kotlin con `AlarmManager.setAlarmClock()` como único programador. El full-screen intent exige postear la notificación desde nativo; dejar el disparo repartido entre JS y Kotlin agrega piezas sin beneficio.
- **No:** mantener el scheduling de `expo-notifications` con Kotlin solo para la pantalla. La notificación seguiría sin `fullScreenIntent`.
- **Sí:** `setAlarmClock()` en lugar de `setExactAndAllowWhileIdle()`. Muestra el ícono de alarma y no lo difiere el ahorro de batería.
- **Sí:** `MediaPlayer` en loop en un foreground service. La notificación del sistema reproduce su sonido una sola vez y no cumple "sigue sonando sin límite".
- **No:** Notifee. Su `loopSound` usa `FLAG_INSISTENT`, que corta el audio cuando se abre la notificación (justo lo que hace el full-screen intent), y el bucle debe depender del servicio, no del estado de la notificación.
- **Sí:** stream `USAGE_ALARM` con el tono de alarma del sistema. Es lo que suena con el teléfono en silencio; coincide con lo que haría la alarma nativa.
- **Sí:** pantalla mínima `alarm.tsx` en este spec. Sin ella no hay forma de detener el sonido ni de probar el disparo.
- **No:** el reto dentro de este spec. El botón **Apagar** solo corta el sonido hasta que SPEC 05 inserte el reto entre el tap y la cancelación de la cadena.
- **No:** `setBypassDnd()` acá. Requiere acceso a política de notificaciones; es setup del dispositivo (SPEC 06).
- **No:** `BOOT_COMPLETED` acá. Tras reiniciar se rearma al abrir la app hasta SPEC 06.
- **Sí:** `expo-notifications` queda solo para el permiso `POST_NOTIFICATIONS` y el handler de foreground.

## Risks

| Riesgo                                                                                    | Mitigación                                                                          |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| HyperOS mata el foreground service o difiere el disparo.                                  | `setAlarmClock` + setup de batería/autostart en SPEC 06; wake lock en el servicio.  |
| Android 14+ restringe `USE_FULL_SCREEN_INTENT`.                                           | No publicamos en Play; es app de alarma. Verificación en dispositivo en SPEC 07.    |
| El canal `alarms` ya existe (creado en SPEC 02) y Android no deja cambiarle el sonido.    | Reinstalación limpia en el primer build de SPEC 07; si no, borrar datos de la app.  |
| Foreground service tipo `mediaPlayback` exige permiso en Android 14+.                     | `FOREGROUND_SERVICE_MEDIA_PLAYBACK` en `app.json`; validado en el build de SPEC 07. |
| Hasta SPEC 05, **Apagar** corta el sonido sin reto (rompe el invariante 1 temporalmente). | Estado intermedio documentado; SPEC 05 inserta el reto antes de cancelar.           |
| La pantalla RN tarda en bootear después del full-screen intent.                           | El tono suena desde el servicio nativo, independiente de que RN cargue.             |
| Primer build nativo puede fallar por el módulo local.                                     | El paso 1 deja el esqueleto compilando antes de agregar lógica.                     |

## What is **not** in this spec

- Reto, aprobación y cancelación de la cadena.
- Boot receiver, batería/autostart y bypass de No Molestar.
- Sonidos propios, vibración, snooze.
- Gestión de alarmas e instalación final en el dispositivo.

Cada uno, si llega, va en su propio spec.
