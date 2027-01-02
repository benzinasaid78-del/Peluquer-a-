// Booking-link slug rules, shared by shop creation and slug changes.
export const RESERVED_SLUGS = new Set([
  "admin", "login", "dashboard", "book", "card", "api", "register", "signup",
  "signin", "logout", "settings", "configuracion", "pelubenzi", "display", "www", "app",
  "help", "soporte", "support", "pricing", "precios", "inicio", "home",
]);

export const cleanSlug = (raw: string) =>
  raw.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");

/** Returns a Spanish error message, or null when the slug is valid. */
export function slugError(slug: string): string | null {
  if (slug.length < 3 || slug.length > 40)
    return "El enlace debe tener entre 3 y 40 caracteres.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    return "Usa solo letras minúsculas, números y guiones, sin espacios ni símbolos.";
  if (RESERVED_SLUGS.has(slug))
    return "Ese enlace está reservado por PeluBenzi. Elige otro.";
  return null;
}
