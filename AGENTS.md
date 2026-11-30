# AGENTS.md — project-alarm

Convenciones de código para cualquier agente que trabaje en este repo. El producto y sus
invariantes están en [`product.md`](./product.md); el stack, los comandos y el árbol de
carpetas en [`README.md`](./README.md). **Este archivo manda en convenciones.**

## Idioma

- Identificadores, nombres de archivo, comandos, commits y comentarios: inglés.
- Documentación (`README.md`, `product.md`, `AGENTS.md`): español.
- Un comentario solo cuando explica un porqué que el código no puede mostrar. Una línea.

## Estilo

- Arrow functions en todo: componentes, hooks, handlers, utilidades.
- Un componente por archivo, aunque el segundo sea de tres líneas. Si hace falta un helper,
  va a `components/` del módulo, no al mismo archivo.
- Props tipadas en la firma del componente. Nada de `React.FC`.
- Nada de `forwardRef`: en React 19 `ref` es una prop normal.
- Una sola interface en el archivo del componente, sin exportar, y solo con props. Cualquier
  otro tipo va a `interfaces/` con sufijo `.interface.ts`.
- `export default` solo en rutas (`src/app/*`), porque Expo Router lo exige. Todo lo demás
  es named export.
- Sin barrels ni `index.ts` de re-export: se importa el archivo exacto.

## Nombres

| Qué                       | Convención             | Ejemplo              |
| ------------------------- | ---------------------- | -------------------- |
| Componente                | PascalCase, sin sufijo | `Button.tsx`         |
| Hook                      | prefijo `use`          | `useAlarmTimer.ts`   |
| Store                     | `.store.ts`            | `alarm.store.ts`     |
| Constantes                | `.constants.ts`        | `alarm.constants.ts` |
| Tipos e interfaces        | minúsculas + sufijo    | `alarm.interface.ts` |
| `StyleSheet` de excepción | `.styles.ts`           | `button.styles.ts`   |
| Ruta                      | kebab-case minúsculas  | `alarm.tsx`          |

Sufijo obligatorio en todo salvo componentes: se sabe de qué carpeta viene sin abrir el
archivo.

## Imports

- Alias único `@/` → `src/`. Prohibido `../../..` para salir de la carpeta propia.
- Orden fijado por `eslint-plugin-simple-import-sort`: `react` → `react-native`/`expo` →
  terceros → `@/` → relativos → css.
- `prettier-plugin-tailwindcss` ordena las clases; no se ordenan a mano.

## Estilos

- 100% Tailwind vía NativeWind, con las clases escritas directo en `className`.
- Prohibido el objeto `styles` al final del archivo: nada de `styles.x`.
- `style` permitido solo si Tailwind no logra el diseño; en ese caso `StyleSheet.create` va
  a `X.styles.ts`.
- Iconos con `@expo/vector-icons` (Ionicons, MaterialIcons, FontAwesome). Nada de lucide,
  heroicons ni tabler.

## Arquitectura

- `src/app` solo rutas. Cero lógica de dominio en una ruta.
- Los padres de nivel 1 de `src` son lo compartido; no existe carpeta `shared`.
- Algo nace en el módulo que lo usa y sube al padre recién cuando un segundo módulo lo
  necesita.
- Un store de Zustand por módulo.
- Módulos en una sola dirección: `app` → los tres; `alarm` → `challenge` y `settings`;
  `challenge` → `settings`; `settings` → nadie.
- El flujo alarma → reto es una sola ruta con dos estados, no dos rutas.
- Los 15 s del reto viven en `settings` y `challenge` los lee.

## No decidir solo

Estas ramas están abiertas a propósito. Preguntar antes de inventar un diseño:

1. Pantallas de gestión de alarmas (listar, crear, editar).
2. Cadena como entidad (grupo con respaldos) vs lista plana de alarmas activas.
3. Código nativo (config plugin vs módulo local vs commitear `android/`).
4. Tests y su runner.

## Herramientas

- No ejecutar `eslint`, `prettier` ni builds por iniciativa propia. Se configuran; el humano
  corre el `--fix`.
- `android/` está gitignoreado y es salida de `expo prebuild`: nunca editarlo a mano.
