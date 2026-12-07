function profileUrl(value, hosts) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && hosts.includes(url.hostname)
      ? url.href
      : "";
  } catch {
    return "";
  }
}
export const supportEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
  import.meta.env.VITE_SUPPORT_EMAIL || "",
)
  ? import.meta.env.VITE_SUPPORT_EMAIL
  : "";
export const socialProfiles = [
  [
    "Instagram",
    profileUrl(import.meta.env.VITE_INSTAGRAM_URL, [
      "instagram.com",
      "www.instagram.com",
    ]),
  ],
  [
    "LinkedIn",
    profileUrl(import.meta.env.VITE_LINKEDIN_URL, [
      "linkedin.com",
      "www.linkedin.com",
    ]),
  ],
].filter(([, url]) => url);
