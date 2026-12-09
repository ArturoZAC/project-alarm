# SPEC 02 — Programación de alarmas exactas

> **Estado:** Aprobado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-08
> **Objetivo:** Programar cada alarma como notificación local exacta de tipo `alarmClock` (próximos 7 días), con permisos, canal y cancelación determinista, sin sonido garantizado ni pantalla completa.

## Scope

**In:**

- Dependencia `expo-notifications ~56.0.26` y su config plugin en `app.json`.
- Permisos Android: `USE_EXACT_ALARM` y `POST_NOTIFICATIONS`.
- Canal de notificaciones `alarms` con importancia alta y sonido default.
- Permisos pedidos al abrir la app.
- Cálculo de ocurrencias: próximas 7 fechas de cada alarma según su `daysOfWeek`.
- Programación con trigger `DATE` e identificador determinista `${alarmId}@YYYY-MM-DD`.
- Contenido de notificación: `sticky: true`, `autoDismiss: false`, `sound: 'default'`, `data.alarmId`.
- Cancelación de las instancias de hoy y cancelación total, reutilizables por SPEC 05.
- Re-armado al abrir la app (sincroniza las próximas 7 fechas).

**Out of scope (para specs futuros):**

- Full-screen intent y sonido garantizado en silencio / stream ALARM (SPEC 03).
- Orquestación alarma → reto y aprobación que cancela (SPEC 05).
- Setup del dispositivo: batería sin restricciones y autostart (SPEC 06).
- Pantallas de gestión (SPEC 07).
- Boot receiver nativo para reagendar tras reiniciar (SPEC 03/06).
- Sonidos propios, vibración personalizada, snooze, bypass de DND.

## Data model

No se persiste estado nuevo: el scheduler deriva todo de `useAlarmStore.alarms` (SPEC 01) y de las notificaciones programadas.

```ts
// src/modules/alarm/alarm.scheduler.ts
export const ALARM_CHANNEL_ID = 'alarms';
export const SCHEDULE_HORIZON_DAYS = 7;

// Una ocurrencia concreta: fecha local + hora/minuto de la alarma.
export interface AlarmOccurrence {
  alarmId: string;
  date: Date;
  identifier: string; // `${alarmId}@${YYYY-MM-DD}` local
}

export const getOccurrences = (alarm: Alarm, from: Date, days: number): AlarmOccurrence[] => ...;
export const ensureAlarmChannel = (): Promise<void> => ...;
export const syncAlarms = (alarms: Alarm[]): Promise<void> => ...;
export const cancelToday = (): Promise<void> => ...;
export const cancelAllAlarms = (): Promise<void> => ...;
```

Convenciones:

- `YYYY-MM-DD` se calcula en hora local (no `toISOString()`, que es UTC y cruza medianoche).
- Solo se programan alarmas con `enabled: true` y ocurrencias futuras (`date > now`).
- El identificador es estable: reprogramar la misma ocurrencia reemplaza la anterior (no duplica).
- A lo sumo `alarms × 7` notificaciones programadas.

## Implementation plan

1. Instalar `expo-notifications@~56.0.26`. En `app.json`: agregar el plugin `expo-notifications` y `android.permissions: ["android.permission.USE_EXACT_ALARM", "android.permission.POST_NOTIFICATIONS"]`. Verificación: `pnpm check`.
2. Agregar a `src/modules/alarm/constants/alarm.constants.ts` las constantes `ALARM_CHANNEL_ID` y `SCHEDULE_HORIZON_DAYS = 7`.
3. Crear `src/modules/alarm/alarm.scheduler.ts` con `getOccurrences`, `ensureAlarmChannel`, `syncAlarms`, `cancelToday` y `cancelAllAlarms`. Verificación: `pnpm check`.
4. Crear `src/modules/alarm/hooks/useAlarmScheduler.ts`: al montar pide permisos (`requestPermissionsAsync`), crea el canal, corre `syncAlarms` y se suscribe a cambios del store para re-sincronizar.
5. Cablear el hook en `src/app/_layout.tsx` (solo la llamada, cero lógica). Verificación: manual en el Redmi.
6. Dejar `cancelToday` y `cancelAllAlarms` exportadas para que SPEC 05 las use al aprobar el reto.

## Acceptance criteria

- [x] `pnpm check` pasa sin errores.
  - Evidencia: corrido por el humano (tsc --noEmit && eslint && prettier -c); único fallo previo fue Prettier por CRLF en dos archivos, ya normalizados a LF.
- [x] `app.json` incluye el plugin `expo-notifications` y los permisos `USE_EXACT_ALARM` y `POST_NOTIFICATIONS`.
- [x] Al abrir la app se crea el canal `alarms` con importancia alta y sonido default, y se solicita el permiso de notificaciones.
  - Evidencia: cadena estática `_layout.tsx:9` → `useAlarmScheduler` → `requestPermissionsAsync` + `syncAlarms` → `ensureAlarmChannel` (`AndroidImportance.HIGH`, sin `sound` para heredar el default del sistema), contrastada con docs de Expo y con el nativo de `expo-notifications` 56.0.26 (`createSoundUriFromArguments` → `DEFAULT_NOTIFICATION_URI`). Confirmación en dispositivo diferida a SPEC 07.
- [x] `getOccurrences(alarm, now, 7)` devuelve solo fechas futuras cuyos días están en `daysOfWeek`, con la hora/minuto de la alarma, máximo 7.
- [x] `syncAlarms` programa una notificación por ocurrencia con identificador `${alarmId}@YYYY-MM-DD`, trigger `DATE` y canal `alarms`.
- [x] El contenido de cada notificación es `sticky: true`, `autoDismiss: false`, `sound: 'default'` y lleva `data.alarmId`.
- [x] Las alarmas con `enabled: false` no generan notificaciones.
- [x] `cancelToday` elimina solo las notificaciones con fecha de hoy y conserva las de días futuros.
- [x] `cancelAllAlarms` elimina todas las notificaciones programadas por la app.
- [x] Reabrir la app reprograma las próximas 7 fechas sin duplicar identificadores.
  - Evidencia: `syncAlarms` se re-ejecuta al montar (`useAlarmScheduler.ts:20`) y envía `identifier` explícito; el nativo de 56.0.26 guarda por clave de identificador (`SharedPreferencesNotificationsStore.saveNotificationRequest`) y reusa el `PendingIntent` con `FLAG_UPDATE_CURRENT`, así que reprogramar reemplaza. Confirmación en dispositivo diferida a SPEC 07.
- [x] No se agrega pantalla, componente visual ni full-screen (SPEC 03).

## Decisions

- **Sí:** trigger `DATE` para las próximas 7 fechas, con identificador determinista. Cancelar "solo hoy" es trivial y sobrevive con la app cerrada.
- **No:** trigger `WEEKLY` repetitivo. Android repetiría solo, pero cancelar una sola ocurrencia de hoy se vuelve complicado.
- **Sí:** `USE_EXACT_ALARM`, que se concede sin prompt en Android 13+. No publicamos en Play, así que su restricción no aplica.
- **No:** `SCHEDULE_EXACT_ALARM`. Obliga a mandar al usuario a ajustes; innecesario para el dispositivo objetivo.
- **No:** `delivery: 'alarmClock'` en este spec. No existe en `expo-notifications` de SDK 56 (llegó en SDK 57); la exactitud la dan `USE_EXACT_ALARM` + `setExactAndAllowWhileIdle()`. El `setAlarmClock()` real va con el módulo nativo del SPEC 03.
- **Sí:** pedir permisos al abrir la app. Se piden una vez y luego se programa.
- **Sí:** solo canal HIGH con sonido default en este spec. El sonido garantizado en silencio y el stream ALARM son del módulo nativo (SPEC 03).
- **No:** boot receiver en este spec. Tras reiniciar, las alarmas de `AlarmManager` se pierden y se rearman al abrir la app; el receiver nativo va en SPEC 03/06.
- **No:** sonidos propios, vibración personalizada, snooze o bypass de DND.

## Risks

| Riesgo                                                        | Mitigación                                                                     |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| HyperOS difiere o mata alarmas en segundo plano.              | Setup de batería/autostart en SPEC 06; `alarmClock` evita el diferido.         |
| Tras reiniciar el teléfono se pierden las alarmas de Android. | Se rearman al abrir la app; boot receiver queda para SPEC 03/06.               |
| En modo silencio la notificación puede no sonar.              | El sonido garantizado (stream ALARM) lo resuelve el módulo nativo del SPEC 03. |
| Más de 7 días sin abrir la app deja alarmas sin programar.    | Horizonte de 7 días; se rearma al abrir. Aceptable para uso diario.            |
| Colisión/reemplazo de identificadores.                        | Identificador determinista `${alarmId}@YYYY-MM-DD`; reprogramar reemplaza.     |

## What is **not** in this spec

- Full-screen intent, sonido en silencio y audio del reto.
- Motor del reto y orquestación de aprobación.
- Batería/autostart y gestión de alarmas.
- Boot receiver, sonidos propios y vibración.

Cada uno, si llega, va en su propio spec.
