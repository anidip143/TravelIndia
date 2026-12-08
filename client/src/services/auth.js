import { API_URL } from "./apiOrigin";
const SESSION_KEY = "travelindia-auth-session";

async function authRequest(path, options = {}) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json", "X-Session-Mode":"cookie", ...options.headers },
      ...options,
      credentials:"include",
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.message || "We couldn't complete that request.");
    return data;
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The sign-in service took too long. Please try again.");
    if (error instanceof TypeError) throw new Error("The sign-in service is unavailable. Please start the TravelIndia server and try again.");
    throw error;
  } finally {
    window.clearTimeout(timer);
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
export const googleConfig = () => authRequest("/api/auth/google");
export const googleLogin = credential => authRequest("/api/auth/google", {method:"POST",body:JSON.stringify({credential})});
export const getCurrentUser = () => {
  const token = getAuthSession()?.token;
  return authRequest("/api/auth/me", { headers: token && !getAuthSession()?.cookie ? { Authorization: `Bearer ${token}` } : {} });
};
export const logoutUser = () => {
  const token = getAuthSession()?.token;
  return authRequest("/api/auth/logout", { method: "POST", headers: token && !getAuthSession()?.cookie ? { Authorization: `Bearer ${token}` } : {} });
};
