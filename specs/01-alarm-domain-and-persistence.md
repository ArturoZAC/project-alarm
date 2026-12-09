# SPEC 01 — Dominio de alarmas y persistencia

> **Estado:** Implementado
> **Depende de:** —
> **Fecha:** 2026-12-08
> **Objetivo:** Modelar la alarma recurrente y su store persistente local, con alta, edición, baja y activación, sin UI ni programación de notificaciones.

## Scope

**In:**

- Tipo `Alarm` con hora, minuto, días de repetición, `enabled` y `createdAt`.
- Store de Zustand `alarm.store.ts` persistido en el dispositivo con AsyncStorage.
- Acciones `addAlarm`, `updateAlarm`, `removeAlarm`, `setEnabled`, `toggleAlarm`.
- Selectores `getActiveAlarms` y `getAlarmById`.
- Validación de `hour`/`minute` y de que `daysOfWeek` no venga vacío.
- Constantes del módulo (clave de storage, versión, días de la semana).

**Out of scope (para specs futuros):**

- Programación de notificaciones y alarmas exactas (SPEC 02).
- Cancelación de las instancias de hoy (SPEC 02/05).
- Full-screen intent (SPEC 03).
- Motor del reto (SPEC 04).
- Orquestación alarma → reto (SPEC 05).
- Settings y setup del dispositivo (SPEC 06).
- Pantallas de gestión y cualquier UI (SPEC 07).
- Tests automatizados (decisión explícita del usuario: ninguno).
- Etiqueta, sonido por alarma, snooze, alarmas de una sola vez.
- Cálculo de próxima ocurrencia y manejo de zona horaria/DST.
- Build/instalación en el dispositivo (`pnpm install`, `prebuild`, `android`) y dejar la app por defecto en el celular: se documenta en SPEC 07.

## Data model

```ts
// src/modules/alarm/interfaces/alarm.interface.ts
export interface Alarm {
  id: string;
  hour: number; // 0-23
  minute: number; // 0-59
  daysOfWeek: number[]; // 0=Domingo ... 6=Sábado; al menos uno
  enabled: boolean;
  createdAt: number; // epoch ms
}

export interface AlarmStoreState {
  alarms: Alarm[];
}

export interface AlarmStoreActions {
  addAlarm: (input: Omit<Alarm, 'id' | 'createdAt'>) => void;
  updateAlarm: (id: string, patch: Partial<Omit<Alarm, 'id'>>) => void;
  removeAlarm: (id: string) => void;
  setEnabled: (id: string, enabled: boolean) => void;
  toggleAlarm: (id: string) => void;
  getActiveAlarms: () => Alarm[];
  getAlarmById: (id: string) => Alarm | undefined;
}

export type AlarmStore = AlarmStoreState & AlarmStoreActions;
```

Convenciones:

- `daysOfWeek` vacío se rechaza en `addAlarm` y en `updateAlarm` si viene en el patch.
- `id` = `Date.now().toString(36) + Math.random().toString(36).slice(2)`, sin dependencia extra.
- Persistencia: `persist` de Zustand con `name: 'alarm-store'`, `version: 1` y `partialize` que guarda solo `alarms`.

## Implementation plan

1. Agregar la dependencia `@react-native-async-storage/async-storage` con pnpm. La instalación/rebuild (`pnpm install`, `prebuild`, `android`) y dejar la app por defecto en el celular se difieren al spec final (SPEC 07).
2. Crear `src/modules/alarm/interfaces/alarm.interface.ts` con los tipos de arriba. Verificación: `pnpm typecheck`.
3. Crear `src/modules/alarm/constants/alarm.constants.ts` con `ALARM_STORAGE_KEY = 'alarm-store'`, `ALARM_STORAGE_VERSION = 1` y `DAYS_OF_WEEK`.
4. Crear `src/modules/alarm/store/alarm.store.ts`: `create` + `persist`, estado `alarms: []` y las cinco acciones más los dos selectores. Verificación: `pnpm typecheck`.
5. La persistencia y el CRUD reales se validan al cablear la pantalla de gestión en SPEC 07 (sin UI aquí). En ese mismo spec final se instala/compila la app y se deja por defecto en el celular.

## Acceptance criteria

- [x] `pnpm typecheck` pasa sin errores (verificado con `pnpm check`: `tsc --noEmit` OK).
- [x] `useAlarmStore` expone `alarms` y las acciones `addAlarm`, `updateAlarm`, `removeAlarm`, `setEnabled`, `toggleAlarm`, `getActiveAlarms`, `getAlarmById`.
- [x] `addAlarm` genera `id` único y `createdAt`, y respeta `hour` 0-23 / `minute` 0-59.
- [x] `addAlarm` y `updateAlarm` no aceptan `daysOfWeek` vacío.
- [x] `toggleAlarm` invierte `enabled`; `setEnabled` lo fija al valor recibido.
- [x] `removeAlarm` elimina la alarma por `id`.
- [x] `getActiveAlarms` devuelve solo alarmas con `enabled: true`.
- [x] El estado se guarda bajo la clave `alarm-store` con `version: 1` (reverificado en SPEC 07).
- [x] No se agrega ninguna pantalla ni componente visual.

## Decisions

- **Sí:** lista plana, no cadena. Aprobar el reto cancela todas las pendientes; la cadena no aporta comportamiento extra en v1 y las apps de reloj nativas usan lista.
- **Sí:** AsyncStorage + `persist` de Zustand. Lista pequeña, sin queries, 100% local (sin backend ni Firebase).
- **Sí:** repetición por días de la semana (0-6, al menos uno). Cubre diaria (todos los días) y subconjuntos, según la programación de cada alarma.
- **No:** modelar la cancelación de "hoy" en el dominio. Es un tema de instancias de notificación y se resuelve en SPEC 02/05.
- **No:** tests automatizados. Decisión explícita del usuario; la verificación es manual.
- **No:** `crypto.randomUUID()`. No está garantizado en el runtime de RN; se usa timestamp + random.
- **No:** etiqueta, sonido por alarma o snooze. Fuera de v1.

## Risks

| Riesgo                                                     | Mitigación                                                      |
| ---------------------------------------------------------- | --------------------------------------------------------------- |
| Este spec no es demostrable por sí solo (sin UI ni tests). | Se valida al integrarse en SPEC 02 y SPEC 07.                   |
| AsyncStorage obliga a rebuild del dev-client.              | Se hace una sola vez en SPEC 07 junto con la instalación final. |
| Colisión de `id` con timestamp + random.                   | Probabilidad despreciable para decenas de alarmas.              |

## What is **not** in this spec

- Programación de notificaciones y alarmas exactas.
- Full-screen intent y audio.
- Motor del reto y orquestación.
- Pantallas, diseño UI/UX y tests.
- Build/instalación y app por defecto en el celular (SPEC 07).

Cada uno, si llega, va en su propio spec.
