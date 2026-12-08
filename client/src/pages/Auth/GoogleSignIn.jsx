import { useEffect, useRef, useState } from "react";
import { googleConfig, googleLogin } from "../../services/auth";

let loadingScript;
function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (!loadingScript) loadingScript = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.remove();
      loadingScript = undefined;
      reject(new Error("Google sign-in could not load. Retry or use your password."));
    };
    const timer = setTimeout(fail, 15000);
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (window.google?.accounts?.id) resolve(window.google.accounts.id);
      else fail();
    };
    script.onerror = fail;
    document.head.appendChild(script);
  });
  return loadingScript;
}

export default function GoogleSignIn({ onSuccess }) {
  const container = useRef(null);
  const success = useRef(onSuccess);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => { success.current = onSuccess; }, [onSuccess]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const target = container.current;
    function fail(error) {
      if (!active) return;
      target.replaceChildren();
      setStatus(error.message);
      setFailed(true);
    }
    const timer = setTimeout(async () => {
      try {
        setFailed(false);
        setStatus("Connecting to Google sign-in…");
        const slow = setTimeout(() => {
          if (active) setStatus("Waiting for the sign-in service to start. This can take about a minute.");
        }, 4000);
        let config;
        try {
          config = await googleConfig(controller.signal);
        } finally {
          clearTimeout(slow);
        }
        if (!active) return;
        if (!config.enabled) { setStatus(""); return; }
        setStatus("Loading the Google button…");
        const google = await loadGoogle();
        if (!active) return;
        google.initialize({ client_id:config.clientId, nonce:config.nonce, ux_mode:"popup",
          auto_select:false, callback:async ({credential}) => {
            if (!active) return;
            target.replaceChildren();
            setStatus("Signing in with Google…");
            try {
              const result = await googleLogin(credential);
              if (active) success.current(result);
            } catch (error) { fail(error); }
          }
        });
        google.renderButton(target, {type:"standard", theme:"outline", size:"large", shape:"pill", text:"continue_with", logo_alignment:"left", width:Math.min(400,target.clientWidth)});
        setStatus("");
      } catch (error) { fail(error); }
    }, 0);
    return () => { active = false; controller.abort(); clearTimeout(timer); target.replaceChildren(); };
  }, [attempt]);
  return <><div className="google-signin" ref={container} />
    {status && <p role={failed ? "alert" : "status"}>{status}</p>}
    {failed && <button className="google-retry" type="button" onClick={() => retry(n => n + 1)}>Retry Google sign-in</button>}
  </>;
}
