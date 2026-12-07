// An empty origin keeps cookies on the Vite or Vercel frontend host.
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
