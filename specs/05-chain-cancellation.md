# SPEC 05 — Aprobar el reto cancela las alarmas del día

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02, SPEC 04
> **Fecha:** 2026-12-09
> **Objetivo:** Que aprobar el reto cancele todas las ocurrencias de hoy de la cadena, sin desactivar las alarmas ni perder la recurrencia de mañana.

## Scope

**In:**

- Campo persistido `lastApprovedOn` en `alarm.store` (fecha local `YYYY-MM-DD` o `null`).
- Acción `markChainApproved()` que guarda la fecha de hoy.
- `syncAlarms` descarta las ocurrencias cuya fecha local sea `lastApprovedOn`; los días futuros se siguen programando.
- `approveChain()` en el módulo `alarm`: marca la cadena, cancela las ocurrencias de hoy y corta sonido/notificación.
- `useAlarmScheduler` pasa `lastApprovedOn` al scheduler y re-sincroniza cuando cambia.
- `alarm.tsx`: al acertar el reto llama `approveChain()` en lugar de `stopAlarm()`.
- Extraer `toLocalDateKey` a `alarm.date.ts` para que store y scheduler usen la misma regla local.

**Out of scope (para specs futuros):**

- Cadena como entidad: grupos, alarmas de respaldo y separación entre ellas.
- Reactivar alarmas, historial de aprobaciones o estadísticas.
- Pantallas de gestión de alarmas (SPEC 07).
- Reagendado tras reiniciar el teléfono y setup de batería/autostart (SPEC 06).
- Bypass de No Molestar (SPEC 06).
- Otros tipos de reto.

## Data model

Cambio aditivo en el store existente (SPEC 01):

```ts
// src/modules/alarm/interfaces/alarm.interface.ts
export interface AlarmStoreState {
  alarms: Alarm[];
  lastApprovedOn: string | null; // 'YYYY-MM-DD' en hora local; null = nunca aprobado
}

export interface AlarmStoreActions {
  // ...las de SPEC 01
  markChainApproved: () => void;
}
```

- Persist `alarm-store` sigue en versión 1: el campo es aditivo y `partialize` lo incluye. Un JSON viejo sin la clave hidrata `undefined`, que se trata como "nunca aprobado".
- `alarms` **no** se modifica: aprobar no toca `enabled` ni `daysOfWeek`.
- La fecha se calcula con la misma función local que los identificadores (`YYYY-MM-DD`, sin `toISOString()`, que cruza medianoche por UTC).

Superficie nueva del módulo `alarm`:

```ts
// src/modules/alarm/alarm.date.ts
export const toLocalDateKey: (date: Date) => string; // 'YYYY-MM-DD'

// src/modules/alarm/alarm.scheduler.ts
export const syncAlarms: (alarms: Alarm[], lastApprovedOn: string | null) => Promise<void>;
export const approveChain: () => Promise<void>; // marca + cancelToday + stopAlarm
```

## Implementation plan

1. Crear `src/modules/alarm/alarm.date.ts` con `toLocalDateKey` (y el `pad` que hoy vive en el scheduler); `alarm.scheduler.ts` lo importa. `getOccurrences` no cambia de comportamiento. Verificación: `pnpm check`.
2. Agregar `lastApprovedOn` y `markChainApproved()` a `alarm.interface.ts` y `alarm.store.ts` (default `null`, incluido en `partialize`). Verificación: `pnpm check`.
3. Cambiar `syncAlarms(alarms, lastApprovedOn)` para descartar las ocurrencias de esa fecha local; el resto (7 días, futuras, `daysOfWeek`) se programa igual.
4. Agregar `approveChain()`: `markChainApproved()`, luego `cancelToday()`, luego `stopAlarm()`.
5. `useAlarmScheduler` pasa `state.lastApprovedOn` en el arranque y en cada cambio del store; `alarm.tsx` llama `approveChain()` al resolver el reto. Verificación: `pnpm check` y dispositivo en SPEC 07.

## Acceptance criteria

- [x] `alarm.store` expone `lastApprovedOn` (default `null`) y `markChainApproved()`, y lo persiste en `alarm-store`.
  - Evidencia: `src/modules/alarm/store/alarm.store.ts:39` (default `null`), `:81` (acción) y `:87` (`partialize` incluye `lastApprovedOn`); `name` es `ALARM_STORAGE_KEY = 'alarm-store'` (`constants/alarm.constants.ts:1`, versión 1 en `:2`); tipos en `interfaces/alarm.interface.ts:12,35`. JSON viejo sin la clave: el merge por defecto de `persist` es `{ ...currentState, ...persistedState }`, así que mantiene el `null` inicial (docs de zustand, `persist` → `merge`); aunque llegara `undefined`, el filtro `!== undefined` nunca coincide.
- [x] `markChainApproved()` guarda la fecha local actual en `YYYY-MM-DD` (sin `toISOString()`).
  - Evidencia: `alarm.store.ts:81` → `toLocalDateKey(new Date())`; `alarm.date.ts:1-4` usa `getFullYear`/`getMonth()`/`getDate()` locales y un `pad` propio. Sin `toISOString()` en `src/` (grep).
- [x] `syncAlarms` no programa ninguna ocurrencia cuyo día local sea `lastApprovedOn`, y sí las de días futuros.
  - Evidencia: `alarm.scheduler.ts:34-42`: arma ocurrencias (`getOccurrences`, horizonte `SCHEDULE_HORIZON_DAYS = 7` en `constants/alarm.constants.ts:4`), descarta `toLocalDateKey(date) === lastApprovedOn` (`:38`) y delega el resto al nativo (`:41`). Una ocurrencia de mañana tiene otra clave de fecha, así que sobrevive.
- [x] `getOccurrences` conserva el comportamiento de SPEC 02 (7 días, futuras, `daysOfWeek`, hora/minuto).
  - Evidencia: `alarm.scheduler.ts:9-32`: itera `offset < days`, arma la fecha local con `alarm.hour`/`alarm.minute` (`:13-19`), descarta `date <= from` (`:21`) y días fuera de `daysOfWeek` (`:22`); identificador `${alarmId}@${YYYY-MM-DD}` (`:7`). Llamado con 7 en `:37`.
- [x] `approveChain()` marca la cadena, cancela las ocurrencias de hoy y corta sonido y notificación.
  - Evidencia: `alarm.scheduler.ts:52-56`: `markChainApproved()` → `await cancelToday()` → `stopAlarm()`. `cancelToday` → `alarm-native.ts:8` → `AlarmNativeModule.kt:41-43` → `AlarmScheduler.kt:33-39` (cancela solo las que tienen la clave de fecha local de hoy). `stopAlarm` → `AlarmNativeModule.kt:49-51` → `AlarmPlaybackService.stop` (`:33-35`) → `onDestroy` libera el `MediaPlayer` (`:70-73`) y `stopForeground(STOP_FOREGROUND_REMOVE)` (`:107-109`) quita la notificación.
- [x] `alarm.tsx` al acertar llama `approveChain()` (una sola llamada) y vuelve atrás.
  - Evidencia: `src/app/alarm.tsx:19-23`: `handleSolved` hace `void approveChain()` (un solo call site; `stopAlarm` ya no se importa) y `router.back()` con fallback a `replace('/')`. Lo invoca el `onSolved` del reto (`useChallenge.ts:67-72`) vía `ChallengePanel.tsx:19-23`, una vez por acierto.
- [x] Las alarmas siguen `enabled` y con sus `daysOfWeek`: mañana se reprograman solas.
  - Evidencia: `markChainApproved` solo escribe `lastApprovedOn` (`alarm.store.ts:81`) y no toca `alarms`; `syncAlarms` sigue programando todas las `enabled` (`alarm.scheduler.ts:36`) y solo filtra el día marcado (`:38`).
- [x] No se cancela ningún día futuro (`cancelAllAlarms` no se usa al aprobar).
  - Evidencia: `approveChain` usa `cancelToday` (`alarm.scheduler.ts:54`); `cancelAllAlarms` (`:46`) no tiene callers en `src/` (grep). El nativo `cancelToday` filtra por la clave de hoy (`AlarmScheduler.kt:33-39`).
- [x] No se agregan grupos, respaldos, pantallas ni otros tipos de reto.
  - Evidencia: `src/modules` sigue teniendo solo `alarm`, `challenge`, `settings` (+ `src/components/Button`); en `alarm` el único archivo nuevo es `alarm.date.ts`; `src/app` sigue con `_layout`, `index`, `alarm` y `+not-found`; no hay entidad de grupo ni respaldo (modelo plano `alarm.interface.ts:1-8`) ni generador de reto nuevo.

Validación diferida a SPEC 07: `pnpm check` y comportamiento en dispositivo.

## Decisions

- **Sí:** cadena = todas las alarmas activas del store, sin entidad nueva. Confirmado: `alarms` es un array plano; los grupos con respaldos quedan para otro spec si alguna vez hacen falta.
- **Sí:** aprobar cancela solo las ocurrencias **de hoy**. product.md: "Si de verdad te despertaste, no necesitás las otras nueve" — las de hoy; mañana la recurrencia sigue viva.
- **No:** poner `enabled: false` en todas. Borraría la recurrencia semanal y obligaría a reactivar a mano cada día.
- **No:** `cancelAllAlarms()`. Mataría también los días futuros ya programados.
- **Sí:** `lastApprovedOn` en `alarm.store`. Es estado del dominio de alarmas, no configuración; `settings` queda para preferencias.
- **Sí:** `cancelToday()` explícito además del filtro en `syncAlarms`. El filtro garantiza que no se reprogramen hoy; la cancelación explícita corta ya las que están armadas, sin depender de que la suscripción del store esté montada.
- **Sí:** fecha local compartida en `alarm.date.ts`. El identificador y la marca deben usar la misma regla o un cambio de día por UTC rompe la cadena.
- **No:** bumpear la versión del persist. El campo es aditivo y `undefined` se trata como "nunca aprobado"; no hay datos que migrar.
- **Sí:** `approveChain()` en `alarm.scheduler.ts`. Es una sola llamada desde la ruta y evita que `alarm.tsx` orqueste store + nativo.

## Risks

- **La suscripción del store no está montada y nadie cancela lo de hoy.** Mitigación: `approveChain()` llama `cancelToday()` explícito; el filtro de `syncAlarms` cubre el próximo arranque.
- **Cambio de día con la app abierta.** Mitigación: la marca es una fecha; cuando el día cambia, `syncAlarms` vuelve a programar con normalidad.
- **Aprobar justo antes de medianoche.** Mitigación: la marca y los identificadores usan la misma función local, así no hay desfase de un día.
- **El usuario espera que "no suene nada más" y mañana la alarma suena igual.** Comportamiento deliberado (recurrencia); se documenta en el spec y en `product.md` ya estaba como "la cadena de hoy".
- **`syncAlarms` con un segundo parámetro rompe llamadas viejas.** Mitigación: solo lo llama `useAlarmScheduler`; el paso 5 actualiza ambos lugares en el mismo cambio.

## What is **not** in this spec

- Grupos, respaldos y separación entre alarmas.
- Reactivación manual, historial y estadísticas.
- Gestión de alarmas, boot, batería y No Molestar.
- Instalación y prueba en el dispositivo.
