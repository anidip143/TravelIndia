import { getAuthSession, clearAuthSession } from "./auth";
const API_URL = import.meta.env.VITE_API_URL || "";

export async function request(path, options = {}) {
  const session = getAuthSession();
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), path === "/api/trip" ? 45000 : 10000);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials:"include",
      headers: { "Content-Type": "application/json", ...(session?.token && !session?.cookie ? { Authorization: "Bearer " + session.token } : {}), ...options.headers },
      signal: controller.signal,
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && session && session.token === getAuthSession()?.token && path !== "/api/auth/login") clearAuthSession();
    if (!response.ok) throw Object.assign(new Error(data.message || "We couldn’t complete that request."), { status: response.status });
    return data;
  } catch (error) {
    if (error.name === "AbortError" || error instanceof TypeError) throw new Error("TravelIndia could not reach the server. Check your connection and retry.");
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

export const createBooking = (booking) => request("/api/bookings", { method: "POST", body: JSON.stringify(booking) });
export const getRecommendations = (preferences) => request("/api/recommendations", { method: "POST", body: JSON.stringify(preferences) });
export const generateTrip = (details) => request("/api/trip", { method: "POST", body: JSON.stringify(details) });
