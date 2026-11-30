# project-alarm — Producto

## Qué es

App Android que reemplaza la alarma del sistema del teléfono. Su razón de existir no es
despertar: es impedir que el usuario despierte a medias.

## El problema

El usuario programa ~10 alarmas. Apaga la primera medio dormido, se alista, sale a tomar
el bus, y ya en la calle la segunda alarma empieza a vibrar. El resultado es exactamente
lo contrario de lo que buscaba: ruido en el peor momento y ninguna garantía de estar
despierto.

## El objetivo

Apagar una alarma no puede ser un gesto reflejo. Al intentarlo, la app exige un reto.
Solo si el reto se aprueba se considera que el usuario está despierto, y se cancelan
todas las alarmas restantes.

> Si de verdad te despertaste, no necesitás las otras nueve.

## Invariantes

1. Una alarma no se apaga sin pasar el reto.
2. Aprobar el reto cancela TODA la cadena de alarmas: ninguna queda pendiente.
3. Fallar el reto no libera la alarma. Se pasa al siguiente problema, sin límite, sin
   rendición, sin rescate.
4. Funciona con el teléfono bloqueado y en silencio.
5. 100% local, offline. Sin backend, sin cuentas, sin servicios externos de notificación.

Romper cualquiera de estos cinco significa que la feature está mal, no que falta pulido.

## Máquina de estados

```
ALARMA SUENA (pantalla completa, sonido 100%, botón "Apagar")
│
├─ toca "Apagar" → RETO (pantalla completa, problema 1, SONIDO OFF)
│   ├─ acierto en < 15s → APROBADO → cancela TODA la cadena → fin
│   ├─ error o ≥ 15s → SONIDO ON (ráfaga ~5s) → RETO (problema 2, OFF) → ...
│   └─ no existe botón de rendirse, saltar ni cerrar
│
└─ no interactúa → sigue sonando, sin límite de tiempo
```

Notas de diseño:

- El botón "Apagar" es la única entrada al reto. No hay "aceptar reto" separado.
- El sonido se corta al entrar al reto y vuelve en ráfaga cuando se falla, para que
  "acepto y me duermo" no sea una salida.
- Cerrar la app o reiniciar el teléfono no apaga la alarma: se rearma al volver.

## Reglas del reto

- Se presenta un problema a la vez.
- Respuesta correcta en menos de 15s → aprobado.
- Respuesta incorrecta o fuera de tiempo → problema nuevo inmediato. El contador de 15s
  empieza de cero en cada problema.
- No hay límite de intentos ni de duración total.
- El valor de 15s es parametrizable, no está hardcodeado en la lógica.

## Plataforma

- **Un solo dispositivo objetivo: Redmi Note 13 Pro (Android, HyperOS).**
- iOS queda fuera de alcance. Motivo: Apple no permite bloquear el descarte de una
  notificación ni garantizar sonido con el móvil en silencio sin un entitlement de
  Critical Alerts aprobado caso por caso.
- No hay publicación en Play Store. Esto habilita full-screen intent y `USE_EXACT_ALARM`
  sin discutir políticas.

## Notificaciones

- Se usan las notificaciones **locales del propio sistema operativo**
  (`AlarmManager` en Android), programadas por el dispositivo.
- Cero tokens, cero Firebase, cero push remoto, cero servidor. Debe funcionar en modo avión.

## Restricciones técnicas conocidas

| Tema              | Realidad                                                                                                                                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alarma exacta     | `delivery: 'alarmClock'` usa `setAlarmClock()` y no la difiere el ahorro de batería. Requiere `USE_EXACT_ALARM` (Android 13+) o `SCHEDULE_EXACT_ALARM`. En Android 14+ viene denegada por defecto a apps nuevas. |
| Anti-descarte     | `sticky: true` impide descartar la notificación con swipe. Es la puerta del candado.                                                                                                                             |
| Pantalla completa | `expo-notifications` NO expone full-screen intent. Requiere módulo nativo o config plugin.                                                                                                                       |
| HyperOS / MIUI    | Mata apps en segundo plano con agresividad. Sin "sin restricciones de batería" + autostart habilitado, la alarma no suena. Es el fallo más probable en este dispositivo.                                         |

## Fuera de alcance (v1)

- iOS.
- Cuentas, sincronización, nube.
- Alarmas compartidas o por ubicación.
- Publicación en tiendas.

## Estado actual

Código reorganizado bajo `src/` (rutas en `src/app`) y sin dominio implementado: no existe
programación de alarmas, ni notificaciones, ni reto, ni persistencia. Lo único real es el
esqueleto de navegación y dos componentes base (`Button`, `Container`).

La estructura del código y las convenciones están en `README.md` y `AGENTS.md`; este
documento describe el producto, no la implementación.

## Pendientes (no bloquean el desarrollo)

- Tipos de reto: matemáticas, escribir frase, memoria, sacudir.
- Cantidad de alarmas de respaldo y separación entre ellas.
- Sonidos propios y gestión de volumen.
- Ráfaga exacta al fallar (hoy asumida en ~5s al 100%).
- Valor final del contador (hoy 15s).
- Estadísticas de fallos e historial.
