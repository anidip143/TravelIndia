import { useEffect, useState, useSyncExternalStore } from "react";
import { getAuthSession } from "./auth";
import { request } from "./api";

function subscribe(refresh) {
  window.addEventListener("storage", refresh);
  window.addEventListener("travelindia-auth-change", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("travelindia-auth-change", refresh);
  };
}
export const useToken = () => useSyncExternalStore(subscribe, () => getAuthSession()?.user?.id || "");
export const send = (url, method, body) => request(url, { method, body: JSON.stringify(body) });
export const signInLink = () => "/auth?next=" + encodeURIComponent(location.pathname + location.search);
export const money = paise => (paise / 100).toLocaleString("en-IN", { style: "currency", currency: "INR" });

export function useResource(url, identity = "") {
  const key = identity + ":" + url;
  const [state, setState] = useState({});
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!url) return;
    let active = true;
    request(url).then(data => {
      if (active) setState({ key, data });
    }).catch(error => {
      if (active) setState({ key, error: error.message });
    });
    return () => { active = false; };
  }, [url, key, revision]);
  const reload = (keep = false) => { if(keep!==true)setState({}); setRevision(n => n + 1); };
  return { ...(state.key === key ? state : {}), reload };
}
