import { useEffect, useRef, useState } from "react";
import { getCurrentUser, googleConfig, googleLogin, linkGoogle } from "../../services/auth";
import { loadGoogleIdentity } from "../../services/googleIdentity";

const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
const configMessage = "Google sign-in isn't configured for this site. You can sign in with your TravelIndia email and password.";

async function confirmSession(result) {
  let profile;
  try { profile = await getCurrentUser(); }
  catch (error) {
    if (error.status !== 401) throw error;
  }
  if (!result.user?.id || profile?.user?.id !== result.user.id) {
    throw Error("Your sign-in cookie could not be confirmed. Allow cookies for TravelIndia and try again.");
  }
  return profile;
}

export default function GoogleSignIn({ onSuccess }) {
  const container = useRef(null);
  const success = useRef(onSuccess);
  const mounted = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { success.current = onSuccess; }, [onSuccess]);

  useEffect(() => {
    mounted.current = true;
    let active = true, submitted = false;
    let observer, slow;
    const controller = new AbortController();
    const target = container.current;
    function fail(cause) {
      if (!active) return;
      observer?.disconnect();
      target.replaceChildren();
      setStatus("");
      setError(cause.message);
    }
    async function receive({credential}) {
      if (!active || submitted) return;
      submitted = true;
      observer?.disconnect();
      target.replaceChildren();
      setStatus("Signing in with Google…");
      try {
        if (!credential) throw Error("Google sign-in was interrupted. Choose your account again.");
        const result = await googleLogin(credential);
        if (!active) return;
        if (result.linkRequired) {
          setPending({id:result.challengeId, email:result.email});
          setStatus("");
          return;
        }
        const profile = await confirmSession(result);
        if (active) success.current(profile);
      } catch (cause) { fail(cause); }
    }
    async function start() {
      setError("");
      setStatus("Connecting to Google sign-in…");
      try {
        if (!/^[\w-]+\.apps\.googleusercontent\.com$/.test(clientId)) throw Error(configMessage);
        slow = setTimeout(() => {
          if (active) setStatus("Waiting for the sign-in service to start. This can take about a minute.");
        }, 4000);
        const config = await googleConfig(controller.signal);
        clearTimeout(slow);
        if (!active) return;
        if (!config.enabled || config.clientId !== clientId) throw Error(configMessage);
        if (config.origin && config.origin !== window.location.origin) {
          throw Error("This website address is not configured for Google sign-in. Open TravelIndia at its official address.");
        }
        setStatus("Loading the Google button…");
        const google = await loadGoogleIdentity();
        if (!active) return;
        google.initialize({client_id:clientId, nonce:config.nonce, callback:receive, ux_mode:"popup",
          auto_select:false, use_fedcm_for_button:true, button_auto_select:false});
        let width = 0;
        const render = () => {
          const next = Math.min(400, Math.floor(target.clientWidth));
          if (!active || submitted || !next || next === width) return;
          width = next;
          target.replaceChildren();
          google.renderButton(target, {
            type:"standard", theme:"outline", size:"large", shape:"pill", text:"continue_with", width,
            click_listener:() => setStatus("Choose your account in Google. If the chooser closed or was blocked, allow pop-ups and select the button again.")
          });
        };
        render();
        observer = new ResizeObserver(render);
        observer.observe(target);
        setStatus("");
      } catch (cause) { fail(cause); }
      finally { clearTimeout(slow); }
    }
    // Defer challenge creation until the Strict Mode probe mount is cleaned up.
    const timer = setTimeout(start, 0);
    return () => {
      active = mounted.current = false;
      controller.abort();
      clearTimeout(timer);
      clearTimeout(slow);
      observer?.disconnect();
      target.replaceChildren();
    };
  }, [attempt]);

  function restart() {
    setPending(null);
    setError("");
    setAttempt(n => n + 1);
  }
  async function confirmLink(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    setBusy(true);
    setError("");
    try {
      const result = await linkGoogle(pending.id, password);
      const profile = await confirmSession(result);
      if (mounted.current) success.current(profile);
    } catch (cause) {
      if (mounted.current) {
        form.reset();
        if (cause.code !== "password_incorrect") setPending(null);
        setError(cause.message);
      }
    } finally { if (mounted.current) setBusy(false); }
  }
  return <section className="google-auth" aria-label="Google sign-in">
    <div className="google-signin" ref={container} />
    {status && <p role="status">{status}</p>}
    {pending && <form onSubmit={confirmLink}>
      <p>Link Google to your existing TravelIndia account for <strong>{pending.email}</strong> by confirming your TravelIndia password.</p>
      <label className="auth-input"><span>Current TravelIndia password</span>
        <input name="password" type="password" autoComplete="current-password" maxLength={256} required />
      </label>
      <button className="auth-submit" disabled={busy}>{busy ? "Linking account…" : "Link Google and sign in"}</button>
      <button type="button" className="google-retry" onClick={restart} disabled={busy}>Cancel linking</button>
    </form>}
    {error && <p role="alert" className="auth-notice error">{error}</p>}
    {error && !pending && <button type="button" className="google-retry" onClick={restart}>Retry Google sign-in</button>}
    <div className="google-divider"><span>OR</span></div>
  </section>;
}
