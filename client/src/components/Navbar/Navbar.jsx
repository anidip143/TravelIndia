import { useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FaBars, FaCompass, FaXmark } from "react-icons/fa6";
import { clearAuthSession, getAuthSession, logoutUser } from "../../services/auth";
import "./Navbar.css";

function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState(() => getAuthSession());
  useEffect(() => {
    const refresh = () => setSession(getAuthSession());
    window.addEventListener("travelindia-auth-change", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("storage", refresh); window.removeEventListener("travelindia-auth-change", refresh); };
  }, []);
  const close = () => setOpen(false);
  const signOut = async () => {
    setBusy(true); setError("");
    try { await logoutUser(); clearAuthSession(); close(); }
    catch (e) { setError(e.message + " Retry sign out."); }
    finally { setBusy(false); }
  };
  return (
    <nav className="navbar" onKeyDown={e => { if (open && e.key === "Escape") { close(); toggle.current?.focus(); } }}>
      <Link className="brand" to="/" onClick={close}><span><FaCompass /></span><b>Travel<span>India</span></b></Link>
      <button ref={toggle} aria-controls="travel-navigation" className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}>{open ? <FaXmark /> : <FaBars />}</button>
      <div id="travel-navigation" className={`nav-menu ${open ? "open" : ""}`}>
        <ul className="nav-links">
          <li><NavLink end to="/" onClick={close}>Home</NavLink></li>
          <li><NavLink to="/explore" onClick={close}>Discover</NavLink></li>
          <li><NavLink to="/packages" onClick={close}>Packages</NavLink></li><li><NavLink to="/hotels" onClick={close}>Stays</NavLink></li>
          <li><NavLink to="/restaurants" onClick={close}>Taste</NavLink></li>
          <li><NavLink to="/trip-planner" onClick={close}>Trip planner</NavLink></li>
        </ul>
        {session?.user ? <div className="nav-account"><Link to="/dashboard" title="Open dashboard">{session.user.name?.split(" ")[0] || "Account"}</Link><button type="button" disabled={busy} onClick={signOut}>{busy ? "Signing out…" : "Sign out"}</button>{error && <span role="alert">{error}</span>}</div> : <Link className="nav-cta" to="/auth" onClick={close}>Sign in</Link>}
      </div>
    </nav>
  );
}

export default Navbar;
