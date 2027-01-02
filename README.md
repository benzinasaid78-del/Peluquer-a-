# PeluBenzi — Sistema de reservas para peluquerías y salones

Reservas online con enlace/QR por salón, agenda del dueño, prevención atómica de doble reserva,
recordatorios (stub intercambiable) y tarjeta de fidelidad por sellos.
Stack: Next.js (App Router) + TypeScript + Tailwind, Firebase Auth + Firestore, despliegue en Vercel.

## Puesta en marcha (Benzina)

1. **Firebase**: crea un proyecto en https://console.firebase.google.com
   - Authentication → activa **Email/Password**.
   - Firestore Database → crea la base de datos (modo producción).
   - Project settings → Your apps → Web (`</>`) → registra la app y copia la config.
   - Firestore → Rules → pega el contenido de `firestore.rules` y publica.
2. **Variables de entorno**: copia `.env.example` a `.env.local` y rellena los valores
   `NEXT_PUBLIC_FIREBASE_*`. En Vercel: Project → Settings → Environment Variables, las mismas.
3. **Local**: `npm install && npm run dev` → http://localhost:3000
4. **Primer salón**: entra en `/login`, crea tu cuenta, crea el salón, añade servicios,
   profesionales y horario en `/dashboard`. Tu página pública será `/book/<tu-enlace>`.
5. **Vercel**: importa este repositorio de GitHub; cada push a `main` despliega.

## Cómo funciona la doble reserva

Cada reserva crea, en una única transacción de Firestore, el documento `bookings` y un
`slotLock` por cada tramo de 15 minutos (`slotLocks/<shop>_<staff>_<fecha>T<hora>`).
Si dos clientes piden la misma hora a la vez, solo una transacción gana; la otra recibe
«Esa hora acaba de ocuparse». Los `slotLocks` no contienen datos del cliente, por eso la
página pública puede leerlos para calcular horas libres sin ver reservas ajenas.

## Datos (Firestore)

`shops, staff, services, openingHours, closures, clients, bookings, slotLocks,
loyaltyCards, loyaltyStamps, reminders` — cada documento lleva `shopId` (aislamiento por salón).
Solo se guardan nombre y teléfono del cliente.

## Pendiente / siguiente fase

- Envío real de recordatorios (WhatsApp/SMS) sustituyendo `src/lib/reminders.ts`.
- QR imprimible del enlace de reservas y aviso de ausencia para fidelidad.
- Informes simples y suscripción mensual.
