import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaCheck, FaLocationDot, FaXmark } from "react-icons/fa6";
import { createBooking } from "../../services/api";

export default function BookingInquiry({ destination, initialMonth, onClose }) {
  const dialog = useRef(null);
  const [step, setStep] = useState(1);
  const [travellers, setTravellers] = useState(2);
  const [month, setMonth] = useState(initialMonth);
  const [stayStyle, setStayStyle] = useState("Boutique comfort");
  const [saving, setSaving] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
  }, []);

  const close = () => dialog.current.close();
  async function recordRequest() {
    setSaving(true);
    setError("");
    try {
      const result = await createBooking({ destinationId: destination.id, travellers, month, stayStyle });
      setReference(result.booking.reference);
    } catch (err) {
      setError(err.message || "Could not record your request. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className="booking-modal" aria-label="Demo booking inquiry"
      onClose={onClose} onClick={event => { if (event.target === dialog.current) close(); }}>
      <button type="button" className="close-modal" aria-label="Close request" onClick={close}>
        <FaXmark aria-hidden="true" />
      </button>
      <div className="booking-layout">
        <div className="booking-image">
          <img src={destination.image} alt="" />
          <div><span>DEMO INQUIRY</span><h2>{destination.name}</h2><p><FaLocationDot /> {destination.location}</p></div>
        </div>
        <div className="booking-body">
          <div className="booking-steps" aria-label={`Step ${step} of 3`}>
            <span className="active">1</span><i /><span className={step >= 2 ? "active" : ""}>2</span><i /><span className={step === 3 ? "active" : ""}>3</span>
          </div>
          {step === 1 && <>
            <h3>Shape your journey</h3>
            <div className="booking-fields">
              <label>Travellers<select value={travellers} onChange={e => setTravellers(Number(e.target.value))}>
                {[1, 2, 3, 4].map(n => <option key={n} value={n}>{n}</option>)}
              </select></label>
              <label>Travel month<input type="month" value={month} onChange={e => setMonth(e.target.value)} /></label>
            </div>
          </>}
          {step === 2 && <>
            <h3>Choose your stay style</h3>
            <div className="stay-options">
              {["Boutique comfort", "Premium luxury"].map(style => <button type="button" key={style}
                className={stayStyle === style ? "selected" : ""} aria-pressed={stayStyle === style}
                onClick={() => setStayStyle(style)}>{style}</button>)}
            </div>
          </>}
          {step === 3 && <>
            <h3>{reference ? "Request recorded" : "Review your demo inquiry"}</h3>
            <Link to={"/booking?destination=" + destination.id}>Continue to dated demo booking</Link>
            <p className="booking-confirmation"><FaCheck /> {travellers} {travellers === 1 ? "traveller" : "travellers"} · {stayStyle}{month && ` · ${month}`}</p>
            {reference && <p role="status" className="reservation-status">Request recorded · {reference}</p>}
            {error && <p role="alert">{error}</p>}
          </>}
          <div className="booking-footer">
            <span>From <strong>{destination.price}</strong> / person</span>
            <div className="booking-actions">
              {step > 1 && !reference && <button type="button" className="booking-back" disabled={saving}
                onClick={() => { setError(""); setStep(step - 1); }}>Back</button>}
              {reference ? <button type="button" onClick={close}>Done</button>
                : step < 3 ? <button type="button" onClick={() => setStep(step + 1)}>Continue <FaArrowRight /></button>
                : <button type="button" disabled={saving} onClick={recordRequest}>{saving ? "Recording…" : "Record request"} <FaArrowRight /></button>}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
