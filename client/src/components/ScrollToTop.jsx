import { useEffect } from "react";
import { useLocation } from "react-router-dom";

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash === "#ani" || hash === "#my-trips") {
      const scroll = () => {
        const target = document.getElementById(hash.slice(1));
        if (target) target.scrollIntoView();
        return !!target;
      };
      if (scroll()) return;
      const observer = new MutationObserver(() => { if (scroll()) observer.disconnect(); });
      observer.observe(document.body, { childList: true, subtree: true });
      return () => observer.disconnect();
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return null;
}

export default ScrollToTop;
