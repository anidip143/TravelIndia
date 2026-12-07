import { useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaClock, FaLocationDot, FaShuffle, FaStar } from "react-icons/fa6";
import {usePlaces} from "../../services/usePlaces";
import "./JourneyMatcher.css";

const moods = [
  { id: 3, label: "Slow & scenic", note: "Backwaters, long lunches and unhurried days", days: "4–5 days" },
  { id: 7, label: "High energy", note: "Fresh air, movement and a little adrenaline", days: "3–4 days" },
  { id: 8, label: "Story seeker", note: "Living history, old lanes and local rituals", days: "3 days" },
  { id: 9, label: "Sun chaser", note: "Salt air, clear water and island time", days: "5–6 days" },
];

function JourneyMatcher() {
  const destinations=usePlaces();
  const available=moods.filter(m=>destinations.some(p=>p.id===m.id));
  const [activeId, setActiveId] = useState(3);
  const activeMood = available.find((mood) => mood.id === activeId) || available[0];
  if(!activeMood)return null;
  const destination = destinations.find((place) => place.id === activeMood.id);
  const surprise = () => {
    const others = available.filter(mood => mood.id !== activeMood.id);
    if (others.length) setActiveId(others[Math.floor(Math.random() * others.length)].id);
  };

  return <section className="journey-matcher"><div className="matcher-heading"><div><span>DISCOVER YOUR TRAVEL MOOD</span><h2>What are you<br /><em>craving right now?</em></h2></div><p>A little inspiration goes a long way. Choose a feeling and we’ll match it to an India escape.</p></div><div className="matcher-layout"><div className="mood-options">{available.map((mood) => <button aria-pressed={activeMood.id === mood.id} className={activeMood.id === mood.id ? "selected" : ""} key={mood.id} onClick={() => setActiveId(mood.id)}><span>{mood.label}</span><small>{mood.note}</small><FaArrowRight /></button>)}<button className="surprise-button" disabled={available.length < 2} onClick={surprise}><FaShuffle /> Surprise me</button></div><article className="mood-result" key={destination.id}><img src={destination.image} alt={destination.name} /><div className="mood-overlay" /><div className="mood-result-top"><span><FaStar /> {destination.rating}</span><span>{destination.category}</span></div><div className="mood-result-copy"><small><FaLocationDot /> {destination.location}</small><h3>{destination.name}</h3><p>{activeMood.note}</p><div className="mood-result-footer"><span><FaClock /> Best as {activeMood.days}</span><Link to={`/trip-planner?destination=${encodeURIComponent(destination.name)}`}>Build this trip <FaArrowRight /></Link></div></div></article></div></section>;
}

export default JourneyMatcher;
