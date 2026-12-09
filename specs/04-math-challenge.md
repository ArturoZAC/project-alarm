# SPEC 04 — Reto matemático al apagar la alarma

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03
> **Fecha:** 2026-12-09
> **Objetivo:** Que tocar "Apagar" no corte el sonido: abra un reto de suma/resta con teclado numérico y 15 s, que solo se libera acertando.

## Scope

**In:**

- Módulo `settings` mínimo: `challengeSeconds` persistido (default 15, parametrizable).
- Módulo `challenge`: generación de problemas, estado, contador de 15 s, validación del input y ráfaga de fallo.
- `alarm.tsx` con dos estados en la misma ruta: **sonando** y **reto**.
- Corte y reanudación del sonido desde el nativo (`setAlarmSoundEnabled`), con el servicio y la notificación vivos.
- Ráfaga de ~5 s de sonido al fallar o agotar el tiempo, y problema nuevo con contador en cero.
- Al acertar: cortar el sonido y volver (sin cancelar la cadena todavía).
- Si la pantalla pierde foco o la app va a background durante el reto, el sonido vuelve.

**Out of scope (para specs futuros):**

- Cancelación de TODA la cadena al aprobar (SPEC 05).
- Otros tipos de reto: frase, memoria, sacudir (product.md, pendientes).
- Pantalla de ajustes para editar `challengeSeconds` (SPEC 07).
- Volumen, sonidos propios, vibración.
- Boot receiver, batería/autostart, bypass de No Molestar (SPEC 06).
- Historial/estadísticas de fallos.

## Data model

Único estado persistido nuevo: los ajustes.

```ts
// src/modules/settings/interfaces/settings.interface.ts
export interface SettingsState {
  challengeSeconds: number; // default 15
}
export interface SettingsActions {
  setChallengeSeconds: (seconds: number) => void;
}
export type SettingsStore = SettingsState & SettingsActions;
```

- Store `settings-store`, versión 1, `partialize` solo `challengeSeconds` (mismo patrón que `alarm.store.ts`).

Estado efímero del reto (no se persiste):

```ts
// src/modules/challenge/interfaces/challenge.interface.ts
export interface ChallengeProblem {
  id: string;
  text: string; // "47 + 28"
  answer: number;
}
export type ChallengePhase = 'answering' | 'burst';
export interface UseChallengeOptions {
  onSolved: () => void;
}
export interface UseChallengeResult {
  problem: ChallengeProblem;
  phase: ChallengePhase;
  secondsLeft: number;
  input: string;
  appendDigit: (digit: string) => void;
  deleteDigit: () => void;
  submit: () => void;
}
```

Superficie nueva del bridge nativo (`src/modules/alarm/alarm-native.ts`):

```ts
export const setAlarmSoundEnabled: (enabled: boolean) => void;
```

Convenciones:

- El reto **no** importa de `alarm` (dirección de módulos): el sonido lo maneja `alarm.tsx` reaccionando a `phase`.
- `challenge` lee `challengeSeconds` de `settings`; el 15 literal no aparece en `challenge`.
- El problema se genera local: dos operandos de 10–99, suma o resta, sin resultados negativos.

## Implementation plan

1. Crear `src/modules/settings/`: `constants/settings.constants.ts` (`SETTINGS_STORAGE_KEY`, `DEFAULT_CHALLENGE_SECONDS = 15`), `interfaces/settings.interface.ts` y `store/settings.store.ts` (Zustand + persist + AsyncStorage). Verificación: `pnpm check`.
2. Agregar `setAlarmSoundEnabled` al nativo: `Function` en `AlarmNativeModule.kt`, acción `ACTION_SET_SOUND` en `AlarmPlaybackService` que hace `player?.start()` / `player?.pause()`, y la firma en `alarm-native.ts`. Verificación: `pnpm check`.
3. Crear `src/modules/challenge/interfaces/challenge.interface.ts`, `constants/challenge.constants.ts` (`MIN_OPERAND = 10`, `MAX_OPERAND = 99`, `BURST_SECONDS = 5`) y `challenge.generator.ts` con `createProblem()`.
4. Crear `src/modules/challenge/hooks/useChallenge.ts`: problema actual, `secondsLeft` con tick de 1 s desde `challengeSeconds`, input, `submit` (correcto → `onSolved`; incorrecto o 0 s → `phase = 'burst'` 5 s → problema nuevo y contador en cero), `appendDigit`/`deleteDigit`. Verificación: `pnpm check`.
5. Convertir `src/app/alarm.tsx` en dos estados: **sonando** (hora + Apagar) y **reto** (problema, contador, teclado, borrar). Apagar pasa a reto; efecto sobre `phase` llama `setAlarmSoundEnabled(phase === 'burst')`; al resolver, `stopAlarm()` y volver. Verificación: `pnpm check`.
6. Reanudar el sonido y descartar el reto cuando la pantalla pierde foco (`useFocusEffect`) o la app pasa a background (`AppState`). Verificación: manual en el teléfono (SPEC 07).

## Acceptance criteria

- [x] `src/modules/settings` expone `useSettingsStore` con `challengeSeconds` persistido en `settings-store` versión 1 (default 15, `partialize` solo `challengeSeconds`).
  - Evidencia: `settings.store.ts:15-31` (`name: SETTINGS_STORAGE_KEY`, `version: SETTINGS_STORAGE_VERSION`, `partialize` solo `challengeSeconds`), `settings.constants.ts:1-4` (`'settings-store'`, `1`, `DEFAULT_CHALLENGE_SECONDS = 15`) y `settings.interface.ts:1-9`.
- [x] `challenge` obtiene la duración del reto de `settings`; el literal 15 no está en el módulo `challenge`.
  - Evidencia: `useChallenge.ts:16` (`challengeSeconds` desde `useSettingsStore`), `:20,27,28` lo usan para `secondsLeft`/`deadline`; sin coincidencias de `15` en `src/modules/challenge/`.
- [x] `createProblem()` genera suma o resta de dos operandos entre 10 y 99, sin resultado negativo, con `answer` correcta y `text` legible.
  - Evidencia: `challenge.generator.ts:6-18` (dos `randomInt(MIN_OPERAND, MAX_OPERAND)`, `MAX_OPERAND - MIN_OPERAND` para la resta con `high`/`low`, `answer` derivada del mismo par, `text` `"a + b"`/`"a - b"`); constantes en `challenge.constants.ts:1-2`.
- [x] Cada entrada al reto y cada fallo generan un problema nuevo y reinician el contador.
  - Evidencia: `useChallenge.ts:17` (problema inicial por montaje; `ChallengePanel` se monta en cada entrada, `alarm.tsx:28-33`), `:24-30` (`startProblem` nuevo problema + `deadline` + `secondsLeft`) invocado desde `:37-40` al terminar `BURST_SECONDS`.
- [x] Tocar **Apagar** deja de sonar (`setAlarmSoundEnabled(false)`) sin detener el servicio ni la notificación, y muestra el reto.
  - Evidencia: `alarm.tsx:39` monta `ChallengePanel` → `ChallengePanel.tsx:24-26` llama `onSoundChange(phase === 'burst')` = `false` → `alarm.tsx:32` `setAlarmSoundEnabled` → `alarm.scheduler.ts:52` → `AlarmNativeModule.kt:53-55` → `AlarmPlaybackService.kt:40-48` (solo `pause()`); `stop`/`stopForeground` (`:33-35`, `:70-76`) no se invocan.
- [x] Al llegar a 0 s o errar: el sonido vuelve ~5 s (`phase === 'burst'`), luego se corta y aparece el problema siguiente.
  - Evidencia: timeout en `useChallenge.ts:46-51` (`remaining === 0` → `fail()`), error en `:67-72`; `fail` (`:32-41`) pone `phase = 'burst'` y agenda `BURST_SECONDS * 1000` (`challenge.constants.ts:4` = 5) → `startProblem` (nuevo problema, `phase = 'answering'`); sonido on/off en `ChallengePanel.tsx:24-26`. Audible en SPEC 07.
- [x] Al acertar: `stopAlarm()` corta sonido y notificación, y la pantalla vuelve atrás.
  - Evidencia: `useChallenge.ts:70` (`onSolved`) → `alarm.tsx:19-23` (`stopAlarm()` + `router.back()/replace('/')`) → `alarm.scheduler.ts:50` → `AlarmNativeModule.kt:49-51` → `AlarmPlaybackService.stop` + `onDestroy` (`:70-76`) libera el player y quita la notificación.
- [x] El reto no tiene botón de rendirse, saltar ni cerrar; solo dígitos, borrar y enviar cuando haya input.
  - Evidencia: `ChallengePanel.tsx:60-79` solo teclado 0-9, `Borrar` y `Enviar` condicionado a `input.length > 0`; sin botón de salida. `useFocusEffect`/`AppState` son el único descarte (`:36-50`).
- [x] Perder foco o pasar a background durante el reto reanuda el sonido y descarta el reto.
  - Evidencia: `ChallengePanel.tsx:28-34` (`handleEscape` → `onSoundChange(true)` + `onEscaped`), `:42` (cleanup de `useFocusEffect`, desacoplado por `escapeRef` para que el cleanup corra solo al perder foco y no al re-renderizar) y `:44-50` (`AppState` distinto de `active`); `onEscaped` en `alarm.tsx:31` vuelve al estado sonando. Evento real en dispositivo: SPEC 07.
- [x] `setAlarmSoundEnabled` pausa/reanuda el `MediaPlayer` sin matar el service ni el wake lock.
  - Evidencia: `alarm-native.ts:11` ↔ `AlarmNativeModule.kt:53-55` ↔ `AlarmPlaybackService.kt:18-20,40-48` (`start()`/`pause()` sobre el player vigente; `setWakeMode` en `:84` sigue intacto y el service/notificación no se tocan). Confirmación audible: SPEC 07.
- [x] No se cancela la cadena, no se agregan otros tipos de reto ni pantalla de ajustes.
  - Evidencia: `alarm.tsx:19-23` solo llama `stopAlarm()` (sin `cancelToday`/`cancelAllAlarms`); `src/app` solo tiene `_layout`, `index`, `+not-found` y `alarm`; `src/modules/challenge/` solo expone generador, hook y panel de suma/resta; no hay pantalla de ajustes.

Validación diferida a SPEC 07: `pnpm check` y comportamiento en dispositivo bloqueado/en silencio.

## Decisions

- **Sí:** `setAlarmSoundEnabled(bool)` en el nativo en lugar de detener el servicio. Cortar el sonido no debe perder la notificación `CATEGORY_ALARM` ni el wake lock; `pause()`/`start()` sobre el `MediaPlayer` existente es una línea.
- **Sí:** store `settings` mínimo ahora. AGENTS.md dice que los 15 s viven en `settings` y `challenge` los lee; product.md exige que el valor sea parametrizable.
- **Sí:** una sola ruta con dos estados. AGENTS.md: "El flujo alarma → reto es una sola ruta con dos estados, no dos rutas".
- **Sí:** suma/resta de 10–99 con teclado numérico. Con opciones, adivinar aprueba 25% de las veces medio dormido; el input obliga a calcular.
- **Sí:** ráfaga de 5 s desde TypeScript. El reto es la única pantalla montada y está en foreground; un temporizador nativo agrega una pieza que no cambia el resultado. Si JS se congela, el sonido igual se reanuda al perder foco.
- **Sí:** al perder foco se reanuda el sonido y el reto se descarta. Sin eso, tocar Home sería un bypass del invariante 1 (apagar sin pasar el reto).
- **No:** cancelar la cadena al aprobar. Eso es SPEC 05; aquí acertar solo corta el sonido, igual que el estado intermedio de SPEC 03.
- **No:** límite de intentos ni de duración total. product.md: sin rendición ni rescate.
- **No:** `challenge` importando `alarm-native`. Rompería la dirección `alarm → challenge`; el efecto de sonido vive en la ruta.

## Risks

- **El reto queda abierto y la alarma muda si el usuario se va sin que llegue el evento de blur.** Mitigación: `useFocusEffect` cubre navegación y `AppState` cubre Home/bloqueo; verificación en dispositivo en SPEC 07.
- **`MediaPlayer.pause()` no existe si el servicio murió (HyperOS).** Mitigación: el toggle es no-op si `player` es null; el servicio sigue siendo la fuente del sonido.
- **El contador de 15 s depende de un timer JS.** Mitigación: al perder foco se reanuda el sonido y se descarta el reto, así un timer congelado no deja la alarma muda.
- **Teclado numérico propio se come el `ScrollView` o el safe area.** Mitigación: pantalla fija sin scroll; ajuste visual en SPEC 07.
- **Doble generación de problema por re-render (StrictMode).** Mitigación: crear el problema en el handler de entrada al reto, no en el cuerpo del componente.

## What is **not** in this spec

- Cancelación de la cadena al aprobar (SPEC 05).
- Otros tipos de reto, ajustes editables, volumen y vibración.
- Boot, batería/autostart, bypass de No Molestar.
- Instalación y prueba en el dispositivo.
