import {supportEmail} from "../../services/publicContacts";
import { send } from "../../services/planner";
import { useState } from "react";
import { FaArrowRight, FaEnvelope, FaPaperPlane, FaWandMagicSparkles } from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import "./Contact.css";

function Contact() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError("");
    try { await send("/api/contact", "POST", data); setSent(true); } catch(e) { setError(e.message); } finally { setBusy(false); }
  }
  return <div className="contact-modern"><Navbar /><main><section className="contact-modern-hero"><div><span><FaWandMagicSparkles /> Here when you need us</span><h1>Let’s make your<br /><em>next move easy.</em></h1><p>Questions, travel ideas, or a little help shaping the details — our team is ready.</p></div><div className="contact-hero-note"><strong>TravelIndia</strong><span>Traveler enquiries</span></div></section><section className="contact-workspace"><aside className="contact-details"><span>CONTACT TRAVELINDIA</span><h2>We’re all ears.</h2><p>Tell us where you are in the planning process. No question is too small.</p>{supportEmail&&<a href={"mailto:"+supportEmail}><i><FaEnvelope/></i><div><small>Email</small><strong>{supportEmail}</strong></div></a>}<p>Messages submitted here appear in the TravelIndia administrator inbox.</p></aside><section className="contact-form-modern"><span>START A CONVERSATION</span><h2>How can we help?</h2>{sent ? <div className="contact-success"><FaPaperPlane /><h3>Message received.</h3><p>Your message has been recorded.</p><button onClick={() => setSent(false)}>Send another message <FaArrowRight /></button></div> : <form onSubmit={submit}><div><label>Your name<input name="name" maxLength={80} required placeholder="Your name" /></label><label>Email address<input name="email" maxLength={254} required type="email" placeholder="you@example.com" /></label></div><label>What can we help with?<select required name="topic" defaultValue=""><option value="" disabled>Select a topic</option><option>Planning a trip</option><option>Booking support</option><option>Partnerships</option><option>Something else</option></select></label><label>Tell us a little more<textarea name="message" maxLength={3000} required rows="5" placeholder="A few details about your question…" /></label>{error && <p role="alert">{error}</p>}<button disabled={busy} type="submit">{busy ? "Sending…" : "Send message"} <FaArrowRight /></button></form>}</section></section></main><Footer /></div>;
}

export default Contact;
