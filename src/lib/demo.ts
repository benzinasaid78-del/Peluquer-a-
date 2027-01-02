import type { Booking, Client, Closure, DayHours, Service, Shop, Staff } from "./types";
import { dateKey } from "./availability";

/** Datos de demostración (solo cuando Firebase no está configurado). */
export const demoShop: Shop = {
  id: "demo", shopId: "demo", ownerUid: "demo", name: "Barbería Central", slug: "barberia-central",
  phone: "974 000 000", address: "Calle Mayor 12, Barbastro", timezone: "Europe/Madrid",
  loyaltyStampsForReward: 10, loyaltyReward: "Corte gratis",
};
export const demoServices: Service[] = [
  { id: "s1", shopId: "demo", name: "Corte de pelo", category: "Peluquería", durationMin: 30, priceEur: 14, active: true },
  { id: "s2", shopId: "demo", name: "Corte + barba", category: "Barbería", durationMin: 45, priceEur: 20, active: true },
  { id: "s3", shopId: "demo", name: "Arreglo de barba", category: "Barbería", durationMin: 20, priceEur: 10, active: true },
  { id: "s4", shopId: "demo", name: "Tinte completo", category: "Color", durationMin: 90, priceEur: 45, active: true },
  { id: "s5", shopId: "demo", name: "Manicura semipermanente", category: "Uñas", durationMin: 60, priceEur: 28, active: true },
  { id: "s6", shopId: "demo", name: "Tratamiento facial", category: "Estética", durationMin: 60, priceEur: 39, active: false },
];
export const demoStaff: Staff[] = [
  { id: "e1", shopId: "demo", name: "Carlos Ruiz", role: "Barbero senior", active: true, serviceIds: ["s1", "s2", "s3"] },
  { id: "e2", shopId: "demo", name: "Lucía Martín", role: "Peluquera", active: true, serviceIds: ["s1", "s4"] },
  { id: "e3", shopId: "demo", name: "Sara López", role: "Esteticista", active: true, serviceIds: ["s5", "s6"] },
  { id: "e4", shopId: "demo", name: "Hugo Vidal", role: "Barbero", active: false, serviceIds: ["s1", "s2", "s3"] },
];
export const defaultDays: DayHours[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  day, open: "10:00", close: "20:00", breakStart: "14:00", breakEnd: "16:00", closed: day === 0,
}));
const names = ["Miguel Ángel Torres", "Javier Navarro", "Alejandro Gil", "Fernando Sanz", "Raúl Ortiz", "Diego Ferrer", "Pablo Herrero", "Iván Castro", "Sergio Molina", "Rubén Aguilar", "María José León", "Carmen Vega", "Ana Belén Ríos", "Laura Quintana", "Nuria Campos"];
export const demoClients: Client[] = names.map((name, i) => ({ id: `c${i + 1}`, shopId: "demo", name, phone: `6${String(10000000 + i * 137913).slice(0, 8)}` }));

function at(dayOffset: number, time: string) {
  const d = new Date(); d.setDate(d.getDate() + dayOffset);
  return `${dateKey(d)}T${time}:00`;
}
function end(start: string, min: number) {
  const [h, m] = start.slice(11, 16).split(":").map(Number);
  const t = h * 60 + m + min;
  return `${start.slice(0, 10)}T${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}:00`;
}
let n = 0;
function bk(day: number, time: string, svc: number, staff: number, client: number, status: Booking["status"] = "confirmed"): Booking {
  const s = demoServices[svc]; const startAt = at(day, time);
  // Demo request time: a few hours before the appointment, staggered so ordering by request is visible.
  const createdAt = new Date(Date.parse(startAt) - (3 + (n % 5) * 7) * 3600_000).toISOString();
  return { id: `b${++n}`, shopId: "demo", staffId: demoStaff[staff].id, serviceId: s.id, serviceName: s.name, clientName: names[client % names.length], clientPhone: demoClients[client % names.length].phone, startAt, endAt: end(startAt, s.durationMin), status, source: client % 3 ? "public" : "manual", priceEur: s.priceEur, createdAt };
}
export function demoBookings(): Booking[] {
  n = 0;
  return [
    bk(-6, "10:00", 0, 0, 0, "done"), bk(-6, "11:00", 1, 0, 1, "done"), bk(-5, "10:30", 3, 1, 10, "done"),
    bk(-5, "17:00", 0, 0, 2, "done"), bk(-4, "12:00", 4, 2, 11, "done"), bk(-4, "18:00", 1, 0, 3, "no_show"),
    bk(-3, "10:00", 0, 1, 12, "done"), bk(-3, "16:30", 2, 0, 4, "done"), bk(-2, "11:30", 1, 0, 5, "done"),
    bk(-2, "18:30", 0, 0, 0, "done"), bk(-1, "10:00", 3, 1, 13, "done"), bk(-1, "12:30", 0, 0, 6, "done"),
    bk(-1, "17:30", 4, 2, 14, "done"), bk(-1, "19:00", 1, 0, 7, "cancelled"),
    bk(0, "10:00", 0, 0, 8), bk(0, "10:45", 1, 0, 9), bk(0, "11:30", 3, 1, 10), bk(0, "12:00", 4, 2, 11),
    bk(0, "16:00", 0, 0, 0), bk(0, "16:30", 2, 0, 2, "pending"), bk(0, "17:30", 1, 0, 3), bk(0, "18:30", 0, 1, 12, "pending"),
    bk(1, "10:30", 0, 0, 4), bk(1, "12:00", 1, 0, 5), bk(1, "17:00", 4, 2, 13), bk(1, "18:00", 0, 0, 6),
    bk(2, "11:00", 3, 1, 14), bk(2, "16:30", 0, 0, 7), bk(3, "10:00", 1, 0, 8), bk(3, "18:30", 2, 0, 9),
    bk(4, "12:30", 0, 1, 10), bk(5, "17:30", 1, 0, 1),
  ].sort((a, b) => a.startAt.localeCompare(b.startAt));
}
export const demoClosures: Closure[] = [];
