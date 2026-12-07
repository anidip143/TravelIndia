import {useToken,send} from "../../services/planner";
import {usePlaces} from "../../services/usePlaces";
import { useNavigate } from "react-router-dom";
import { lazy, Suspense, useState } from "react";
import { FaArrowRight, FaCalendarDays, FaCheck, FaDownload, FaHeart, FaHotel, FaLightbulb, FaLocationDot, FaMapLocationDot, FaMoneyBillWave, FaPaperPlane, FaShareNodes, FaUtensils } from "react-icons/fa6";
import openGoogleMaps from "../../utils/openGoogleMaps";
import generatePDF from "../../utils/generatePDF";
import "./AITripResult.css";

const Map = lazy(() => import("../Map/Map"));

function AITripResult({ trip, onReset }) {
  const [activeDay, setActiveDay] = useState(0);
  const navigate = useNavigate();
  const [saveError, setSaveError] = useState("");
  const [shared, setShared] = useState(false);
  const currentDay = trip.days?.[activeDay] || trip.days?.[0];
  const canShowMap = Number.isFinite(trip.latitude) && Number.isFinite(trip.longitude);

  const token=useToken(),places=usePlaces(),[saving,setSaving]=useState(false);
  const place=places.find(p=>p.name.toLowerCase()===trip.destination.toLowerCase());
  const notes=[trip.hotel?.name,trip.hotel?.address,...(trip.restaurants||[]).map(r=>r.name+" · "+r.address),...(trip.tips||[])].filter(Boolean);
  const saveTrip = async () => {
    if(token && place){
      setSaving(true);setSaveError("");
      try{const saved=await send("/api/planner/trips","POST",{title:trip.destination+" itinerary",departure:trip.departure||"",days:trip.days.map(d=>({destinationId:place.id,activities:d.activities})),notes,expenses:[],budgetPaise:trip.budgetPaise ?? Math.round((Number(String(trip.budget).replace(/[^0-9.]/g,""))||0)*100)});navigate("/trip-planner/"+saved.trip.id);}
      catch(e){setSaveError(e.message);}finally{setSaving(false);}return;
    }
    try { localStorage.setItem("travelindia-saved-trip", JSON.stringify(trip)); } catch { setSaveError("Browser storage is unavailable. Download the PDF to keep your itinerary."); return; }
    navigate("/trip-planner?draft=" + Date.now() + "#my-trips");
  };
  const shareTrip = async () => {
    const text = [trip.destination,...trip.days.flatMap(d=>[d.day,...d.activities]),trip.budget].join("\n");
    try {
      if (navigator.share) await navigator.share({ title: `${trip.destination} itinerary`, text });
      else await navigator.clipboard.writeText(text);
      setShared(true);
    } catch (error) { if (error.name !== "AbortError") setSaveError("Sharing is unavailable. Download the itinerary PDF to share a copy."); }
  };

  return <section className="trip-result" aria-live="polite"><div className="itinerary-result-hero"><div className="result-hero-copy"><span><FaPaperPlane /> YOUR ESTIMATED ITINERARY</span><h1>{trip.destination}</h1><p>{trip.days?.length || 0} considered days · {trip.travelType || "Your"} escape · {trip.budget}</p><div className="result-hero-tags"><b><FaCheck /> Day-by-day plan</b><b><FaCheck /> Places to stay & taste</b></div></div><div className="result-actions"><button type="button" className="result-action secondary" onClick={shareTrip}><FaShareNodes /> {shared ? "Shared" : "Share"}</button><button type="button" className="result-action secondary" disabled={saving} onClick={saveTrip}><FaHeart /> {saving?"Saving…":token&&place?"Save itinerary":"Save draft to my trips"}</button><button type="button" className="result-action" onClick={() => generatePDF(trip)}><FaDownload /> Download PDF</button></div></div>{saveError && <p role="alert">{saveError}</p>}<div className="itinerary-layout"><aside className="day-navigator"><div><span>YOUR ROUTE</span><h2>{trip.days?.length || 0} days, at your pace.</h2></div><div className="day-nav-list">{trip.days?.map((day, index) => <button type="button" className={activeDay === index ? "active" : ""} onClick={() => setActiveDay(index)} key={`${day.day}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b><span>{day.day}<small>{day.activities?.length || 0} moments</small></span><FaArrowRight /></button>)}</div><button type="button" className="open-map-button" onClick={() => openGoogleMaps(trip.destination)}><FaMapLocationDot /> Open in Google Maps</button></aside><div className="itinerary-content"><article className="active-day-card"><div className="active-day-top"><span>DAY {String(activeDay + 1).padStart(2, "0")}</span><h2>{currentDay?.day}</h2><p>A gentle framework, with plenty of space to make the day your own.</p></div><ol>{currentDay?.activities?.map((activity, index) => <li key={`${activity}-${index}`}><b>{String(index + 1).padStart(2, "0")}</b><span>{activity}</span><FaLocationDot /></li>)}</ol></article><article className="map-preview-card"><div><span><FaMapLocationDot /> ROUTE OVERVIEW</span><h3>See your escape in context.</h3><p>Use the map to get a feel for the area and start shaping the little details.</p><button type="button" onClick={() => openGoogleMaps(trip.destination)}>View destination <FaArrowRight /></button></div>{canShowMap ? <Suspense fallback={<div className="map-preview-loading">Loading your route…</div>}><Map latitude={trip.latitude} longitude={trip.longitude} destination={trip.destination} hotel={trip.hotel?.name} hotelLatitude={trip.hotelLatitude} hotelLongitude={trip.hotelLongitude} restaurantLocations={trip.restaurantLocations} /></Suspense> : <div className="map-preview-placeholder"><FaLocationDot /><span>{trip.destination}</span><small>Open in Maps for the full route</small></div>}</article></div></div><section className="trip-insights"><article className="insight-card stay-card"><span className="insight-icon"><FaHotel /></span><small>REST WELL</small><h3>{trip.hotel?.name || "A handpicked stay"}</h3><p>{trip.hotel?.address || trip.destination}</p><button type="button" onClick={() => openGoogleMaps(trip.hotel?.address || trip.destination)}>Find this stay <FaArrowRight /></button></article><article className="insight-card taste-card"><span className="insight-icon"><FaUtensils /></span><small>MAKE ROOM FOR FLAVOUR</small><h3>Tables worth seeking out.</h3><ul>{trip.restaurants?.slice(0, 2).map((item, index) => <li key={`${item.name}-${index}`}><b>{item.name}</b><span>{item.address}</span></li>)}</ul></article><article className="insight-card money-card"><span className="insight-icon"><FaMoneyBillWave /></span><small>TRIP ESTIMATE</small><h3>{trip.budget}</h3><p>For the overall journey, designed to flex with your choices.</p><div className="budget-line"><i /><span>Comfortable total budget</span></div></article><article className="insight-card tip-card"><span className="insight-icon"><FaLightbulb /></span><small>ANI&apos;S NOTES</small><h3>Travel a little lighter.</h3><ul>{trip.tips.map((tip, index) => <li key={`${tip}-${index}`}>{tip}</li>)}</ul></article></section><div className="result-footer"><div><span><FaCalendarDays /> READY WHEN YOU ARE</span><h2>Want to try a different direction?</h2></div><button type="button" onClick={onReset}>Plan another trip <FaArrowRight /></button></div></section>;
}

export default AITripResult;
