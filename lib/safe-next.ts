// Where to send a customer after logging in. Safe to import anywhere.

/** Only same-site paths, never another website (or the admin panel). */
export const safeNext = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") && !s.startsWith("/admin") ? s : "/account";
};
