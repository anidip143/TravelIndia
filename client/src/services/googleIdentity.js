let sdkPromise;

export function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timeout);
      script.onload = script.onerror = null;
      script.remove();
      sdkPromise = undefined;
      reject(Error("Google sign-in could not load. Check your connection and browser privacy settings, then retry."));
    };
    const timeout = setTimeout(fail, 25000);
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onerror = fail;
    script.onload = () => {
      if (!window.google?.accounts?.id) return fail();
      clearTimeout(timeout);
      resolve(window.google.accounts.id);
    };
    document.head.appendChild(script);
  });
  return sdkPromise;
}
