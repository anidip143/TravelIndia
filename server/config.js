function clientOrigin(value, production) {
  let url;
  try { url = new URL(value || (production ? "" : "http://localhost:5173")); }
  catch { throw new Error("Set CLIENT_URL to a valid frontend origin."); }
  if (!["http:", "https:"].includes(url.protocol) || (production && url.protocol !== "https:") ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("Set CLIENT_URL to the frontend origin. Production requires HTTPS.");
  }
  return url.origin;
}

function calendarDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}
function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
module.exports = { clientOrigin, calendarDate, validEmail };
