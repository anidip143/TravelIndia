import { useEffect } from "react";
import { useLocation } from "react-router-dom";
export default function PageMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const name =
      pathname.split("/").filter(Boolean)[0]?.replaceAll("-", " ") ||
      "India travel planner";
    function title() {
      const heading = document.querySelector("main h1");
      document.title = (heading?.textContent.trim() || name) + " | TravelIndia";
    }
    title();
    const observer = new MutationObserver(title);
    observer.observe(document.getElementById("root"), {
      childList: true,
      subtree: true,
    });
    return () => observer.disconnect();
  }, [pathname]);
  return null;
}
