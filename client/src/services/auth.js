const SESSION_KEY = "travelindia-auth-session";
let memorySession = null;

async function authRequest(path, options = {}, { timeoutMs = 90000, retryStartup = false } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = window.setTimeout(abort, timeoutMs);
  options.signal?.addEventListener("abort", abort, { once: true });
  if (options.signal?.aborted) abort();
  try {
    for (;;) {
      const response = await fetch(path, {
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
      if (!response.ok || !isJson) throw Object.assign(new Error(data.message || "The sign-in service is unavailable. Please try again."), { code:data.code, status:response.status });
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
  try {
    const cached = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (cached && ("token" in cached || "cookie" in cached)) {
      if (!cached.user?.id) { localStorage.removeItem(SESSION_KEY); return null; }
      const migrated = {user:cached.user, revision:crypto.randomUUID()};
      localStorage.setItem(SESSION_KEY, JSON.stringify(migrated));
      return migrated;
    }
    return cached;
  } catch { return memorySession; }
}

export function storeAuthSession(session) {
  memorySession = {user:session.user, revision:crypto.randomUUID()};
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(memorySession)); } catch { /* Cookies still authenticate the browser. */ }
  window.dispatchEvent(new Event("travelindia-auth-change"));
}

export function clearAuthSession() {
  memorySession = null;
  try { localStorage.removeItem(SESSION_KEY); } catch { /* Storage may be disabled. */ }
  window.dispatchEvent(new Event("travelindia-auth-change"));
}

export async function restoreAuthSession() {
  const cached = getAuthSession();
  try {
    const {user} = await authRequest("/api/auth/session", {cache:"no-store"}, {retryStartup:true});
    if (getAuthSession()?.revision !== cached?.revision) return;
    if (user && JSON.stringify(user) !== JSON.stringify(cached?.user)) storeAuthSession({user});
    if (!user && cached) clearAuthSession();
  } catch { /* A temporary outage must not sign the traveler out. */ }
}

export const registerUser = (details) => authRequest("/api/auth/register", { method: "POST", body: JSON.stringify(details) });
export const loginUser = (details) => authRequest("/api/auth/login", { method: "POST", body: JSON.stringify(details) });
// Only discovery can be repeated. The credential POST consumes a one-time challenge.
export const googleConfig = signal => authRequest("/api/auth/google", {signal, cache:"no-store"}, {timeoutMs:90000, retryStartup:true});
export const googleLogin = credential => authRequest("/api/auth/google", {method:"POST",body:JSON.stringify({credential})}, {timeoutMs:90000});
export const linkGoogle = (challengeId, password) => authRequest("/api/auth/google/link", {method:"POST",body:JSON.stringify({challengeId,password})}, {timeoutMs:90000});
export const getCurrentUser = () => authRequest("/api/auth/me", {cache:"no-store"}, {timeoutMs:90000, retryStartup:true});
export const logoutUser = () => authRequest("/api/auth/logout", { method:"POST" });
