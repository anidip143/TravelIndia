import GoogleSignIn from "./GoogleSignIn";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FaArrowRight, FaCheck, FaEnvelope, FaEye, FaEyeSlash, FaLock, FaShieldHalved, FaUser } from "react-icons/fa6";
import { loginUser, registerUser, storeAuthSession } from "../../services/auth";
import cloud from "../../assets/auth/cloud.png";
import plane from "../../assets/auth/plane.png";
import travel from "../../assets/auth/travel.png";
import "./Auth.css";

const emptyForm = { name: "", email: "", password: "", confirmPassword: "" };

function Auth() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next") || "/dashboard";
  const [signup, setSignup] = useState(location.pathname === "/register");
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (event) => setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  const changeMode = (nextSignup) => { setSignup(nextSignup); setError(""); setMessage(""); setForm(emptyForm); };
  function completeLogin(response) {
      storeAuthSession({ token: response.user.id, cookie: true, user: response.user });
      setMessage(response.message || "You are signed in.");
      navigate(/^\/(trip-planner|destination|dashboard|wishlist|booking|admin)(\/|\?|$)/.test(next) ? next : "/", { replace: true });
  }
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(""); setMessage("");
    const name = form.name.trim(); const email = form.email.trim().toLowerCase(); const password = form.password;
    if (signup && name.length < 2) return setError("Please enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Your password must contain at least 8 characters.");
    if (signup && password !== form.confirmPassword) return setError("Your passwords do not match.");
    setLoading(true);
    try {
      const response = signup ? await registerUser({ name, email, password }) : await loginUser({ email, password });
      completeLogin(response);
    } catch (requestError) { setError(requestError.message || "We couldn't sign you in. Please try again."); } finally { setLoading(false); }
  };

  return <main className="auth-page"><img src={cloud} className="auth-cloud" alt="" /><img src={plane} className="auth-plane" alt="" /><div className="auth-container"><section className="auth-story"><Link to="/" className="auth-brand" style={{textDecoration:"none"}} aria-label="TravelIndia home"><FaShieldHalved /> TRAVELINDIA</Link><div className="auth-image"><img src={travel} alt="A traveller looking across India" /></div><h1>Every great<br /><em>journey starts here.</em></h1><p>Save your plans, revisit your favourite places and let Ani make every escape feel personal.</p><div className="auth-benefits"><span><FaCheck /> Keep itineraries together</span><span><FaCheck /> Save places worth revisiting</span></div></section><section className="auth-panel"><div className="auth-card"><span className="auth-kicker">{signup ? "CREATE YOUR ACCOUNT" : "WELCOME BACK"}</span><h2>{signup ? "Make travel more personal." : "Good to see you again."}</h2><p>{signup ? "A few details and your TravelIndia space is ready." : "Sign in to pick up where your travel plans left off."}</p><GoogleSignIn onSuccess={completeLogin} /><form onSubmit={handleSubmit} noValidate>{signup && <label className="auth-input"><span>Full name</span><div><FaUser /><input name="name" value={form.name} onChange={update} autoComplete="name" placeholder="Your name" required /></div></label>}<label className="auth-input"><span>Email address</span><div><FaEnvelope /><input type="email" name="email" value={form.email} onChange={update} autoComplete="email" placeholder="you@example.com" required /></div></label><label className="auth-input"><span>Password</span><div><FaLock /><input type={showPassword ? "text" : "password"} name="password" value={form.password} onChange={update} autoComplete={signup ? "new-password" : "current-password"} placeholder="At least 8 characters" required /><button type="button" className="password-toggle" onClick={() => setShowPassword((previous) => !previous)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <FaEyeSlash /> : <FaEye />}</button></div></label>{signup && <label className="auth-input"><span>Confirm password</span><div><FaLock /><input type={showPassword ? "text" : "password"} name="confirmPassword" value={form.confirmPassword} onChange={update} autoComplete="new-password" placeholder="Repeat your password" required /></div></label>}<button className="auth-submit" disabled={loading}>{loading ? <><span className="auth-spinner" /> {signup ? "Creating your account…" : "Signing you in…"}</> : <>{signup ? "Create account" : "Sign in"} <FaArrowRight /></>}</button></form>{error && <p className="auth-notice error" role="alert">{error}</p>}{message && <p className="auth-notice success" role="status"><FaCheck /> {message}</p>}<a href="/forgot-password">Forgot password?</a><p className="auth-security"><FaShieldHalved /> Your password is protected with secure hashing.</p><div className="auth-switch">{signup ? <>Already have an account? <button type="button" onClick={() => changeMode(false)}>Sign in</button></> : <>New to TravelIndia? <button type="button" onClick={() => changeMode(true)}>Create an account</button></>}</div></div></section></div></main>;
}

export default Auth;
