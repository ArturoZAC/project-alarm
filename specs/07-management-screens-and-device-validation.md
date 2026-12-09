# SPEC 07 — Pantallas de gestión, ajustes y validación en el dispositivo

> **Estado:** Aprobado
> **Depende de:** SPEC 01, SPEC 02, SPEC 03, SPEC 04, SPEC 05, SPEC 06
> **Fecha:** 2026-12-09
> **Objetivo:** Poder crear, editar y borrar alarmas y tocar el setup del dispositivo desde la app, y cerrar la validación diferida en el Redmi.

## Scope

**In:**

- `src/app/index.tsx` deja de ser un placeholder: lista las alarmas del store ordenadas por hora, con toggle, estado vacío y acceso a alta y ajustes.
- `src/app/edit-alarm.tsx`: alta y edición en una sola ruta (`id` opcional), con **Guardar** y **Eliminar** (con confirmación).
- Componentes de la lista y del formulario en `src/modules/alarm/components/`: fila de alarma, stepper de hora, selector de días y formulario.
- `alarm.format.ts` con `formatTime` y `formatDays`; `alarm.tsx` reusa `formatTime`.
- `src/app/settings.tsx` con dos secciones: segundos del reto (stepper 5–30) y setup del dispositivo (batería y autostart).
- Setup del dispositivo: `DeviceSetupPanel` en `src/modules/alarm/components/` (usa las funciones de SPEC 06) y se elimina el `Alert` suelto de `useDeviceSetup`.
- Checklist de build e instalación en el spec, con los comandos y las pruebas que corre el humano.

**Out of scope (para specs futuros):**

- Alarmas de respaldo, grupos y separación entre alarmas.
- Otros tipos de reto, sonidos propios, vibración.
- Reagendar por cambio de hora o de zona horaria.
- Widget, notificaciones de "próxima alarma" o pantalla de bienvenida.
- Diseño final, animaciones y temas.
- Tests de cualquier tipo.

## Data model

No agrega estado persistido. Reutiliza:

- `alarm.store` de SPEC 01 (`alarms`, `addAlarm`, `updateAlarm`, `removeAlarm`, `setEnabled`, `getAlarmById`) y `lastApprovedOn` de SPEC 05.
- `settings.store` de SPEC 04 (`challengeSeconds`, `setChallengeSeconds`).
- Las funciones nativas de SPEC 06 (`isIgnoringBatteryOptimizations`, `openBatteryOptimizationSettings`, `openAutostartSettings`).

Constantes nuevas en `src/modules/settings/constants/settings.constants.ts`:

```ts
export const MIN_CHALLENGE_SECONDS = 5;
export const MAX_CHALLENGE_SECONDS = 30;
```

Rutas nuevas (todas en `src/app`, sin lógica de dominio):

- `index.tsx` → `/`: lista de alarmas con toggle.
- `edit-alarm.tsx` → `/edit-alarm`: alta (sin `id`) y edición (`?id=`).
- `settings.tsx` → `/settings`: reto y setup del dispositivo.
- `alarm.tsx` (existente) → `/alarm?id=`: pantalla que suena; su flujo no se toca.

## Implementation plan

1. Crear `src/modules/alarm/alarm.format.ts` con `formatTime(hour, minute)` (`HH:MM`) y `formatDays(daysOfWeek)` (`Lun, Mar` o `Todos los días`); `src/app/alarm.tsx` reemplaza su `formatTime` local por el import. Verificación: `pnpm check`.
2. Crear `src/modules/alarm/components/AlarmListItem.tsx` (hora, días, `Switch` y tap para editar) y reescribir `src/app/index.tsx`: lista ordenada por hora, estado vacío, botón de alta y acceso a ajustes en el header. Verificación: `pnpm check`.
3. Crear `TimeStepper.tsx` (hora 0–23 y minuto 0–59 con `+`/`-` y wrap) y `DayPicker.tsx` (chips de los 7 días desde `DAYS_OF_WEEK`, `label.slice(0, 3)`, no deja quedar en cero). Verificación: `pnpm check`.
4. Crear `AlarmForm.tsx` (estado local, guarda deshabilitado sin días, botón **Eliminar** con `Alert` de confirmación cuando edita) y `src/app/edit-alarm.tsx` que lee `id`, carga la alarma y guarda con `addAlarm` o `updateAlarm`, y vuelve atrás. Verificación: `pnpm check`.
5. Agregar `MIN_CHALLENGE_SECONDS`/`MAX_CHALLENGE_SECONDS`, crear `ChallengeSecondsStepper.tsx` y `src/app/settings.tsx`. Verificación: `pnpm check`.
6. Crear `DeviceSetupPanel.tsx` en `src/modules/alarm/components/`: estado real de la exención de batería (re-chequeado al volver a foco) y botones de batería y autostart; montarlo en `settings.tsx` y borrar `useDeviceSetup.ts` y su uso en `_layout.tsx`. Verificación: `pnpm check`.
7. Escribir la sección **Build e instalación** de este spec con los comandos y la lista de pruebas en el teléfono. Verificación: lectura.

## Build e instalación

Los comandos los corre el humano; el agente no ejecuta builds.

```bash
pnpm check                 # tsc + eslint + prettier
npx expo prebuild --clean  # regenera android/ desde app.json y los plugins
pnpm android               # compila e instala en el Redmi
```

Pruebas en el dispositivo, en este orden:

1. Crear una alarma 2 minutos adelante, con el día de hoy, y dejarla activa.
2. Bloquear el teléfono y esperar: pantalla completa, sonido en bucle y notificación.
3. Tocar **Apagar**, fallar el reto (sonido vuelve ~5 s, problema nuevo) y acertar.
4. Confirmar que la alarma de hoy no vuelve a sonar y que mañana reaparece en la lista.
5. Reiniciar el teléfono con una alarma futura cargada: debe sonar sin abrir la app.
6. Con No Molestar activo y el teléfono en silencio: debe sonar igual.
7. En ajustes: batería sin restricciones activa, autostart abre la pantalla de HyperOS, y el contador del reto guarda entre reinicios de la app.

## Acceptance criteria

- [x] `/` lista solo las alarmas del store, ordenadas por hora, con hora, días y `Switch` de `enabled`.
  - Evidencia: `src/app/index.tsx:14,16` (selector `state.alarms` y `[...alarms].sort(byTime)`, sobre una copia, sin mutar el array del store), `:39-45` (`key={alarm.id}`); `AlarmListItem.tsx:17-18` (`formatTime`, `formatDays`) y `:20` (`Switch value={alarm.enabled}`).
- [x] El `Switch` llama `setEnabled` y el cambio se refleja en el store y en el rearme de ocurrencias.
  - Evidencia: `AlarmListItem.tsx:9,20` (`onToggle` → `onValueChange`); `index.tsx:15,44` (`setEnabled(alarm.id, enabled)`); `alarm.store.ts:69-72` escribe `enabled`; `useAlarmScheduler.ts:25-27` se suscribe al store y llama `syncAlarms`, que filtra por `enabled` (`alarm.scheduler.ts:35-41`); `AlarmScheduler.kt:19-27` cancela los identificadores que dejaron de estar deseados. Que el `Switch` anidado en la fila no dispare también el `onPress` se confirma en el dispositivo.
- [x] Sin alarmas, la lista muestra un estado vacío con botón para crear la primera.
  - Evidencia: `index.tsx:36-37` (texto "Todavía no hay alarmas." cuando `sortedAlarms.length === 0`) y `:50-51` (botón "Nueva alarma", visible también con la lista vacía).
- [x] Tocar una alarma abre `/edit-alarm?id=` con sus valores cargados.
  - Evidencia: `index.tsx:18,43` (`router.push({ pathname: '/edit-alarm', params: { id } })`); `edit-alarm.tsx:11,13` lee `id` y busca la alarma; `AlarmForm.tsx:17-20` inicializa hora, minutos, días y `enabled` desde `alarm`. Si la ruta se abre por deep link antes de que el store rehidrate, el formulario arranca con los valores por defecto; desde la lista el store ya está hidratado.
- [x] `/edit-alarm` sin `id` crea con `addAlarm` y vuelve atrás; con `id` actualiza con `updateAlarm`.
  - Evidencia: `edit-alarm.tsx:23-28` (`alarm ? updateAlarm(alarm.id, input) : addAlarm(input)` + `back()`), `:18-21` (`router.back()` con `canGoBack`, si no `replace('/')`); un `id` inexistente deja `alarm` en `undefined` (`:13`) y cae en `addAlarm`, como pide `Risks`.
- [x] **Guardar** está deshabilitado si no hay ningún día seleccionado; el store sigue validando hora y días.
  - Evidencia: `AlarmForm.tsx:47` (`disabled={daysOfWeek.length === 0}`; `Button` reenvía `disabled` al `TouchableOpacity`, `Button.tsx:7-9`); `alarm.store.ts:23-33` (`isValidTime`/`hasValidDays`) aplicado en `addAlarm` (`:41-42`) y `updateAlarm` (`:58-59`).
- [x] **Eliminar** pide confirmación con `Alert` y llama `removeAlarm`; no aparece al crear.
  - Evidencia: `AlarmForm.tsx:27-34` (`Alert.alert` con "Cancelar"/"Eliminar" `destructive` → `onRemove`), `:50` (solo si existe `onRemove`); `edit-alarm.tsx:43` pasa `onRemove` únicamente cuando hay `alarm`, y `:30-35` llama `removeAlarm` y vuelve atrás.
- [x] El stepper de hora hace wrap (23 → 0) y el de minutos también (59 → 0).
  - Evidencia: `TimeStepper.tsx:8` (`wrap` con módulo positivo, cubre también 0 → 23 y 0 → 59), `:17-18` aplicado a 24 horas y 60 minutos; `:23-31` los `+`/`-` llaman `stepHour`/`stepMinute`, así el valor nunca sale de rango.
- [x] `/settings` muestra `challengeSeconds` del store y el stepper lo mantiene entre 5 y 30 y lo persiste.
  - Evidencia: `settings.tsx:9-10,20` (valor y setter de `useSettingsStore`); `ChallengeSecondsStepper.tsx:17-18` (`Math.min(MAX, Math.max(MIN, seconds + delta))`) con `STEP = 5` (`:9`); `settings.constants.ts:6-7` (5 y 30); `settings.store.ts:19-23` acepta el valor y `:26-29` lo persiste con `persist`. Persistencia entre reinicios: paso 7 en el dispositivo.
- [x] El panel de setup muestra el estado real de `isIgnoringBatteryOptimizations` y abre batería y autostart con las funciones de SPEC 06.
  - Evidencia: `DeviceSetupPanel.tsx:14` (estado inicial leído del módulo), `:16-20` (re-chequeo con `useFocusEffect` al recuperar foco), `:26` (texto según `isExempt`), `:28-29` (botones); `alarm-native.ts:12-14,19-23` reexporta las tres; `AlarmNativeModule.kt:62-88` las implementa. Que las pantallas abran en HyperOS: dispositivo.
- [x] `useDeviceSetup` y el `Alert` de batería al iniciar ya no existen; `_layout.tsx` no los monta.
  - Evidencia: `src/modules/alarm/hooks/` solo contiene `useAlarmScheduler.ts` (el archivo se borró); `_layout.tsx:1-16` monta solo `useAlarmScheduler`; `useDeviceSetup` no aparece en `src` (solo en specs) y el único `Alert` del código es el de eliminar (`AlarmForm.tsx:3,30`).
- [x] `alarm.format.ts` es el único lugar con `formatTime`; `alarm.tsx` lo importa.
  - Evidencia: `alarm.format.ts:3-4` es la única definición (grep de `formatTime` en `src`); `alarm.tsx:7,36` lo importa; `AlarmListItem.tsx:3` también. `formatDays` (`:6-12`) sale de `DAYS_OF_WEEK` con `label.slice(0, 3)` y "Todos los días".
- [x] No hay dependencias nuevas, ni campos persistidos nuevos, ni lógica de dominio en `src/app`.
  - Evidencia: `package.json:19-48` sin picker ni launcher (`pnpm-lock.yaml` sin `datetimepicker`/`intent-launcher`); `alarm.store.ts:83-88` y `settings.store.ts:25-30` persisten los mismos campos de SPEC 01/04 y las versiones de storage siguen en 1; `src/app` solo compone componentes: el comparador `byTime` (`index.tsx:10`) y el alias `AlarmInput` (`edit-alarm.tsx:8`) son wiring.

Validación en dispositivo: la sección **Build e instalación** la ejecuta el humano; cubre `pnpm check`, prebuild, instalación y los 7 pasos en el Redmi.

## Decisions

- **Sí:** alta y edición en una sola ruta `edit-alarm.tsx`. Evita duplicar formulario y no choca con `alarm.tsx`, que ya usa `project-alarm://alarm?id=`.
- **Sí:** stepper propio para hora y minutos. Un picker nativo suma `@react-native-community/datetimepicker`, otra dependencia nativa y otra build, para un control de dos números.
- **Sí:** `formatTime`/`formatDays` en `alarm.format.ts`. Hoy `alarm.tsx` tiene su copia; con la lista serían tres.
- **Sí:** setup dentro de `/settings` y borrar el `Alert` de SPEC 06. El estado real se re-chequea al volver del sistema, y el `Alert` no mostraba si quedó resuelto.
- **Sí:** `DeviceSetupPanel` en `modules/alarm`, no en `modules/settings`. `settings` no puede importar `alarm` (dirección de AGENTS); la ruta compone ambos.
- **Sí:** lista ordenada por hora. Es el orden en que el usuario piensa su día; el store guarda por inserción.
- **Sí:** borrar con `Alert` de confirmación. Es eliminar datos sin deshacer.
- **No:** swipe para borrar ni long-press. Gesto oculto para una acción destructiva.
- **No:** `toggleAlarm` en la fila. `setEnabled` con el valor del `Switch` evita un doble toggle por doble evento.
- **No:** tests. El usuario no los quiere; la validación es el checklist de dispositivo.

## Risks

- **`prebuild --clean` borra `android/`.** Mitigación: el módulo nativo vive en `modules/alarm-native/android/` y se autolinkea; el `android/` de la raíz es salida generada y está gitignoreado.
- **El panel de batería puede mostrar estado viejo si el usuario no vuelve con `back`.** Mitigación: `useFocusEffect` re-chequea al recuperar foco.
- **HiperOS puede ignorar la exención de batería igual.** Mitigación: el checklist incluye reinicio y prueba real; si falla, es un problema de OEM y va a otro spec.
- **El formulario puede quedar con un `id` inexistente (alarma borrada).** Mitigación: si `getAlarmById` no encuentra, se trata como alta nueva.
- **Cambiar el contador del reto con una alarma sonando.** Mitigación: `useChallenge` lee el valor al montar cada problema; se valida en el paso 7 del checklist.

## What is **not** in this spec

- Grupos, respaldos y separación entre alarmas.
- Otros tipos de reto, sonidos, vibración, temas y animaciones.
- Reagendar por cambio de hora o zona horaria.
- Widget o notificación de próxima alarma.
- Tests de cualquier tipo.
