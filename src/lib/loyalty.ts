export const cleanPhone = (p: string) => p.replace(/\D/g, "");
export async function phoneHash(phone: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cleanPhone(phone)));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const newToken = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const cardUrl = (token: string) => `${typeof window !== "undefined" ? window.location.origin : ""}/card/${token}`;
