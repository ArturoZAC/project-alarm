# project-alarm

Alarma de Android que impide despertar a medias: apagarla exige resolver un reto, y
aprobarlo cancela toda la cadena de alarmas. 100% local, sin backend, sin cuentas.

El producto y sus invariantes están en [`product.md`](./product.md). Las convenciones de
código están en [`AGENTS.md`](./AGENTS.md). Este archivo describe el stack, los comandos y
la estructura.

## Stack

- Expo SDK 56 (`expo ~56.0.4`), React Native 0.85.3, React 19.2.3
- Expo Router `~56.2.6`, rutas en `src/app`
- NativeWind + Tailwind 3.4 (`global.css`)
- Zustand 4
- pnpm 11 con `node-linker=hoisted`

## Requisitos

- Node y pnpm 11
- Dispositivo objetivo: Redmi Note 13 Pro (HyperOS)
- `expo-dev-client`: la app no corre en Expo Go

## Comandos

| Comando              | Qué hace                      |
| -------------------- | ----------------------------- |
| `pnpm start`         | Metro con dev client          |
| `pnpm android`       | Build y corrida en celular    |
| `pnpm prebuild`      | Regenera `android/`           |
| `pnpm lint`          | ESLint                        |
| `pnpm format`        | Prettier + plugin de Tailwind |
| `pnpm build:dev`     | EAS Build (development)       |
| `pnpm build:preview` | EAS Build (preview)           |
| `pnpm build:prod`    | EAS Build (production)        |

`android/` está gitignoreado y se regenera con `prebuild`: nunca se edita a mano.

## Estructura

Estructura objetivo. La migración desde el template está pendiente.

```
src/
├── app/                  rutas (screens), nada más
│   ├── _layout.tsx
│   ├── index.tsx
│   ├── alarm.tsx         flujo alarma ↔ reto
│   └── +not-found.tsx
├── components/           UI transversal (Button, Container)
├── hooks/
├── store/
├── constants/
├── interfaces/           tipos e interfaces exportados
└── modules/
    ├── alarm/            { components, hooks, store, constants, interfaces }
    ├── challenge/        { components, hooks, store, constants, interfaces }
    └── settings/         { components, hooks, store, constants, interfaces }
```

Los archivos de configuración (`app.json`, `tsconfig.json`, `metro.config.js`,
`babel.config.js`, `tailwind.config.js`, `eslint.config.js`, `prettier.config.js`,
`eas.json`, `global.css`) quedan en la raíz: Expo Router solo detecta `src/app` en esa
posición, y `src/app` tiene precedencia sobre un `app/` en la raíz.

## Estado

Esqueleto de navegación sin dominio: no hay alarmas, notificaciones, reto ni persistencia.
