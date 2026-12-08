import { API_URL } from "./apiOrigin";
const SESSION_KEY = "travelindia-auth-session";

async function authRequest(path, options = {}, { timeoutMs = 8000, retryStartup = false } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = window.setTimeout(abort, timeoutMs);
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) abort();
  try {
    for (;;) {
      const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: { Accept: "application/json", "Content-Type": "application/json", "X-Session-Mode":"cookie", ...options.headers },
        credentials:"include",
        signal: controller.signal,
      });
      if (response.status === 204 && options.method === "POST") return {};
      const isJson = response.headers.get("content-type")?.includes("application/json");
      // A sleeping host can serve a gateway error or an HTML loading page before Express starts.
      if (retryStartup && ([502, 503, 504].includes(response.status) || (response.ok && !isJson))) {
        await response.body?.cancel();
        await new Promise(resolve => window.setTimeout(resolve, 3000));
        continue;
      }
      const data = isJson ? await response.json() : {};
      if (!response.ok || !isJson) throw new Error(data.message || "The sign-in service is unavailable. Please try again.");
      return data;
    }
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The sign-in service took too long. Please try again.");
    if (error instanceof TypeError) throw new Error("Couldn’t reach TravelIndia. Check your connection and try again.");
    throw error;
  } finally {
    window.clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
  }
}

export function getAuthSession() {
  try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch { return null; }
}

export function storeAuthSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event("travelindia-auth-change"));
}

export function clearAuthSession() {
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("travelindia-auth-change"));
}

export const registerUser = (details) => authRequest("/api/auth/register", { method: "POST", body: JSON.stringify(details) });
export const loginUser = (details) => authRequest("/api/auth/login", { method: "POST", body: JSON.stringify(details) });
// Only discovery can be repeated. The credential POST consumes a one-time challenge.
export const googleConfig = signal => authRequest("/api/auth/google", {signal, cache:"no-store"}, {timeoutMs:90000, retryStartup:true});
export const googleLogin = credential => authRequest("/api/auth/google", {method:"POST",body:JSON.stringify({credential})}, {timeoutMs:90000});
export const getCurrentUser = () => {
  const token = getAuthSession()?.token;
  return authRequest("/api/auth/me", { headers: token && !getAuthSession()?.cookie ? { Authorization: `Bearer ${token}` } : {} });
};
export const logoutUser = () => {
  const token = getAuthSession()?.token;
  return authRequest("/api/auth/logout", { method: "POST", headers: token && !getAuthSession()?.cookie ? { Authorization: `Bearer ${token}` } : {} });
};
