export interface Shop { id: string; shopId: string; ownerUid: string; name: string; slug: string; previousSlugs?: string[]; phone?: string; address?: string; timezone: string; loyaltyStampsForReward: number; loyaltyReward: string; loyaltyAbsenceWeeks?: number; slotIntervalMinutes?: number; createdAt?: unknown; }
export interface Staff { id: string; shopId: string; name: string; active: boolean; role?: string; serviceIds?: string[]; }
export interface Service { id: string; shopId: string; name: string; durationMin: number; priceEur: number; active: boolean; category?: string; }
export interface DayHours { day: number; open: string; close: string; breakStart?: string; breakEnd?: string; closed: boolean; }
export interface OpeningHours { id: string; shopId: string; days: DayHours[]; }
export interface Closure { id: string; shopId: string; date: string; reason?: string; }
export interface Client { id: string; shopId: string; name: string; phone: string; notes?: string; lastAbsenceReminderAt?: string; }
export type BookingStatus = "pending" | "confirmed" | "cancelled" | "no_show" | "done";
export interface Booking { id: string; shopId: string; staffId: string; serviceId: string; serviceName: string; clientName: string; clientPhone: string; startAt: string; endAt: string; status: BookingStatus; source: "public" | "manual"; priceEur?: number; createdAt?: unknown; }
export interface SlotLock { id: string; shopId: string; staffId: string; startAt: string; endAt: string; bookingId: string; }
/** Public, privacy-safe copy of a booking for the in-salon TV display (no phone). */
export interface DisplayBooking { id: string; shopId: string; date: string; startAt: string; endAt: string; firstName: string; serviceName: string; staffName: string; status: BookingStatus; }
export interface LoyaltyCard { id: string; shopId: string; phone?: string; phoneHash?: string; name: string; stamps: number; lastStampAt?: string; redemptions?: number; }
export interface PublicCard { id: string; shopId: string; shopSlug: string; shopName: string; clientName: string; clientRef: string; phoneHash: string; stamps: number; stampsForReward: number; reward: string; }
export interface LoyaltyStamp { id: string; shopId: string; phone: string; createdAt?: unknown; }
export interface Reminder { id: string; shopId: string; bookingId?: string; phone: string; sendAt: string; status: "pending" | "sent" | "failed"; channel: string; type?: "booking" | "absence"; message?: string; }
