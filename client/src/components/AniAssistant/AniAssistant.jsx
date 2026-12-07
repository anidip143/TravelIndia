import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaArrowRight, FaLocationDot, FaPaperPlane, FaStar, FaWandMagicSparkles, FaXmark } from "react-icons/fa6";
import {usePlaces} from "../../services/usePlaces";
import "./AniAssistant.css";

const starter = { id: 1, role: "ani", text: "Hi, I’m Ani. Tell me the kind of India you want to experience, and I’ll handpick an escape for you." };

function recommendationsFor(prompt,destinations) {
  const text = prompt.toLowerCase();
  let matches = destinations.filter((place) => `${place.name} ${place.location} ${place.category}`.toLowerCase().includes(text));
  if (!matches.length && /beach|sea|island|coast|relax/.test(text)) matches = destinations.filter((place) => place.category === "Beach");
  if (!matches.length && /mountain|hill|snow|trek|adventure/.test(text)) matches = destinations.filter((place) => ["Adventure", "Hill Station"].includes(place.category));
  if (!matches.length && /heritage|history|culture|fort|palace|temple/.test(text)) matches = destinations.filter((place) => place.category === "Historical");
  if (!matches.length && /nature|quiet|wellness|green|calm/.test(text)) matches = destinations.filter((place) => ["Backwaters", "Hill Station"].includes(place.category));
  return (matches.length ? matches : [...destinations].sort((a, b) => b.rating - a.rating)).slice(0, 2);
}

function AniAssistant({ open, onClose }) {
  const destinations=usePlaces();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([starter]);
  const [input, setInput] = useState("");
  const inputRef = useRef(null);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  if (!open) return null;
  const send = (prompt) => {
    const text = (prompt || input).trim();
    if (!text) return;
    const places = recommendationsFor(text, destinations);
    const reply = places.length ? "Here are suggestions from our destination guides. Pick one to plan your trip." : "There are no available guides for this search.";
    setMessages(items => [...items, {id: crypto.randomUUID(), role:"user", text}, {id: crypto.randomUUID(), role:"ani", text:reply, places}]);
    setInput("");
  };
  const reset = () => { setMessages([{ ...starter, id: Date.now() }]); setInput(""); };

  return <aside onKeyDown={e => { if (e.key === "Escape") onClose(); }} className="ani-assistant" aria-label="Ask Ani travel assistant"><header><div className="ani-identity"><span><FaWandMagicSparkles /></span><div><strong>Ani</strong><small><i /> Your travel designer</small></div></div><div className="ani-actions"><button onClick={reset}>New chat</button><button onClick={onClose} aria-label="Close Ask Ani"><FaXmark /></button></div></header><div className="ani-intro"><FaWandMagicSparkles /> Personal recommendations · No endless searching</div><section className="ani-conversation">{messages.map((message) => <div className={`ani-message ${message.role}`} key={message.id}><p>{message.text}</p>{message.places && <div className="ani-recommendations">{message.places.map((place) => <article key={place.id}><img src={place.image} alt="" /><div><small><FaLocationDot /> {place.location}</small><strong>{place.name}</strong><span><FaStar /> {place.rating} · From {place.price}</span></div><button onClick={() => navigate(`/trip-planner?destination=${encodeURIComponent(place.name)}`)}>Plan <FaArrowRight /></button></article>)}</div>}</div>)}<div className="ani-chips"><button onClick={() => send("A peaceful beach escape")}>Beach escape</button><button onClick={() => send("A mountain adventure")}>Mountain adventure</button><button onClick={() => send("Heritage and culture")}>Heritage & culture</button></div></section><form onSubmit={(event) => { event.preventDefault(); send(); }}><input ref={inputRef} aria-label="Ask about destinations" maxLength={500} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Try “a quiet Kerala weekend”" /><button disabled={!input.trim()} aria-label="Send message"><FaPaperPlane /></button></form></aside>;
}

export default AniAssistant;
