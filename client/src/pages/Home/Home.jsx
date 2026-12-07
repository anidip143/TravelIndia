import { useRef, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaArrowRight, FaBolt, FaCalendarDays, FaCheck, FaChevronLeft,
  FaChevronRight, FaCompass, FaLocationDot, FaMagnifyingGlass,
  FaMessage, FaPlay, FaShieldHalved, FaSliders,
  FaStar, FaWandMagicSparkles
} from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import AniAssistant from "../../components/AniAssistant/AniAssistant";
import JourneyMatcher from "../../components/JourneyMatcher/JourneyMatcher";
import {usePlaces} from "../../services/usePlaces";
import {useResource} from "../../services/planner";
import {HomeExtras} from "../Portal/Information";
import heroImage from "../../assets/images/india-banner.jpg";
import BookingInquiry from "./BookingInquiry";
import "./Home.css";



function Home() {
  const destinations=usePlaces(),content=useResource("/api/content");
  const testimonials=(content.data?.reviews||[]).map(r=>[r.name,r.city,r.text,r.name[0],r.sample,r.id]);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All escapes");
  const [booking, setBooking] = useState(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [story, setStory] = useState(0);
  const filters = ["All escapes", "Beach", "Adventure", "Heritage", "Nature"];
  const suggestions = useMemo(() => destinations.filter((destination) => `${destination.name} ${destination.location}`.toLowerCase().includes(query.toLowerCase())).slice(0, 5), [query,destinations]);
  const visibleDestinations = useMemo(() => destinations.filter((destination) => {
    const matchesSearch = `${destination.name} ${destination.location} ${destination.category}`.toLowerCase().includes(query.toLowerCase());
    const matchesFilter = activeFilter === "All escapes" || destination.category === activeFilter || (activeFilter === "Heritage" && destination.category === "Historical") || (activeFilter === "Nature" && ["Backwaters", "Hill Station"].includes(destination.category));
    return matchesSearch && matchesFilter;
  }), [query, activeFilter,destinations]);

  const featured = visibleDestinations.filter(p => query || activeFilter !== "All escapes" || p.featured).slice(0, 6);
  const assistantButton = useRef(null);
  const bookingTrigger = useRef(null);
  const handleHeroSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (travelDate) params.set("date", travelDate);
    navigate(`/explore${params.size ? `?${params}` : ""}`);
  };

  return (
    <div className="luxury-home">
      <Navbar />
      <main>
        <section className="cinematic-hero" style={{ backgroundImage: `url(${heroImage})` }}>
          <div className="hero-shade" />
          <div className="hero-orb hero-orb-one" /><div className="hero-orb hero-orb-two" />
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="eyebrow light"><FaWandMagicSparkles /> Curated journeys, beautifully made</div>
              <h1>India, in a<br /><em>different light.</em></h1>
              <p>Thoughtfully designed stays, soulful experiences and seamless planning for the journey you’ll remember.</p>
              <div className="hero-actions">
                <a className="primary-action" href="#discover">Explore destinations <FaArrowRight /></a>
                <button className="video-action" onClick={() => document.getElementById("discover")?.scrollIntoView({ behavior: "smooth" })}><span><FaPlay /></span> Browse the collection</button>
              </div>
            </div>
            <div className="hero-floating-card card-top"><span className="mini-icon"><FaCompass /></span><div><small>Next favourite</small><strong>Discover hidden India</strong></div></div>
            <div className="hero-floating-card card-bottom"><div className="avatar-stack"><i>R</i><i>A</i><i>K</i></div><div><strong>TravelIndia guides</strong><small>for exploring India</small></div><span className="rating"><FaStar /> 4.9</span></div>
          </div>
          <div className="hero-search-wrap">
            <form className="hero-search" onSubmit={handleHeroSearch}>
              <div className="search-field destination-field" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setShowSuggestions(false); }} onKeyDown={e => { if (e.key === "Escape") setShowSuggestions(false); }}><FaLocationDot /><div><label htmlFor="hero-destination">Where to?</label><input id="hero-destination" value={query} onFocus={() => setShowSuggestions(true)} onChange={(event) => { setQuery(event.target.value); setShowSuggestions(true); }} placeholder="Search Goa, Manali, Kerala..." autoComplete="off" /></div>{showSuggestions && <div className="destination-suggestions">{suggestions.length ? suggestions.map((place) => <button type="button" key={place.id} onMouseDown={(event) => event.preventDefault()} onClick={() => { setQuery(place.name); setShowSuggestions(false); }}><img src={place.image} alt="" /><span><strong>{place.name}</strong><small>{place.location}</small></span></button>) : <p>No destination found</p>}</div>}</div>
              <div className="search-field date-field"><FaCalendarDays /><div><label htmlFor="hero-date">When</label><input id="hero-date" type="date" min={new Date().toISOString().slice(0, 10)} value={travelDate} onChange={(event) => setTravelDate(event.target.value)} aria-label="Travel date" /></div></div>
              <button type="submit"><FaMagnifyingGlass /><span>Find a trip</span></button>
            </form>
          </div>
        </section>

        <section className="trust-strip">
          <span><FaShieldHalved /> Curated stay ideas</span><span><FaBolt /> Plans in minutes, not days</span><span><FaCheck /> Demo booking estimates</span>
        </section>

        <section className="discovery-section" id="discover">
          <div className="section-heading">
            <div><div className="eyebrow"><FaCompass /> Start somewhere extraordinary</div><h2>Find the journey<br />that feels like <em>you.</em></h2></div>
            <p>From mountain mornings to moonlit coastlines, let India surprise you in all the right ways.</p>
          </div>
          <div className="explore-toolbar"><div className="filter-pills">{filters.map((filter) => <button key={filter} onClick={() => setActiveFilter(filter)} className={activeFilter === filter ? "is-active" : ""}>{filter}</button>)}</div><Link to="/explore" className="text-link">See all destinations <FaArrowRight /></Link></div>
          <div className="destination-showcase">
            {featured.map((place, index) => <article className={`escape-card escape-${index + 1}`} key={place.id}>
              <img src={place.image} alt={place.name} /><div className="card-gradient" />
              <div className="destination-meta"><span><FaStar /> {place.rating}</span><span>{place.category}</span></div>
              <div className="escape-content"><small><FaLocationDot /> {place.location}</small><h3><Link style={{color:"inherit"}} to={"/destination/"+place.id}>{place.name}</Link></h3><p>{place.description}</p><div><strong>From {place.price}</strong><button onClick={event => { bookingTrigger.current = event.currentTarget; setBooking(place); }} aria-label={`Plan a trip to ${place.name}`}><FaArrowRight /></button></div></div>
            </article>)}
          </div>
          {featured.length === 0 && <div className="no-results">No escapes match that search. Try a different destination.</div>}
        </section>

        <section className="planner-banner"><div className="planner-pattern" /><div className="planner-content"><div className="eyebrow light"><FaWandMagicSparkles /> Meet your trip designer</div><h2>A trip made<br />around <em>your rhythm.</em></h2><p>Tell us your travel style. Our itinerary assistant will turn it into a day-by-day journey in seconds.</p><button className="primary-action" onClick={() => navigate("/trip-planner")}>Build my itinerary <FaArrowRight /></button></div><div className="itinerary-preview"><div className="preview-top"><span>YOUR 4-DAY ESCAPE</span><FaSliders /></div><h3>Kerala, unhurried</h3><div className="timeline"><div><b>01</b><p><strong>Arrive in Kochi</strong><small>Sunset walk · Fort Kochi</small></p></div><div><b>02</b><p><strong>Backwater retreat</strong><small>Alleppey · Houseboat stay</small></p></div><div><b>03</b><p><strong>Munnar in bloom</strong><small>Tea trails · Local tasting</small></p></div></div><div className="preview-price"><span>Estimated for 2</span><strong>₹32,800</strong></div></div></section>

        <section className="stories-section"><div className="section-heading"><div><div className="eyebrow"><FaMessage /> Traveler reviews</div><h2>Stories from the<br /><em>well-travelled.</em></h2></div><div className="carousel-controls"><button disabled={testimonials.length<2} aria-label="Previous story" onClick={() => setStory((story + testimonials.length - 1) % testimonials.length)}><FaChevronLeft /></button><button disabled={testimonials.length<2} aria-label="Next story" onClick={() => setStory((story + 1) % testimonials.length)}><FaChevronRight /></button></div></div>{!testimonials.length && <p role="status">{content.error ? "Reviews are unavailable right now." : content.data ? "No published reviews yet." : "Loading reviews…"}</p>}<div className="testimonial-track">{[...testimonials.slice(story), ...testimonials.slice(0, story)].map(([name, city, quote, initials,sample,id]) => <article className="testimonial" key={id}><div className="quote-mark">“</div><p>{quote}</p><div className="traveller"><span>{initials}</span><div><strong>{name}</strong><small>{city}{sample?" · Sample review":""}</small></div><div className="stars"><FaStar /><FaStar /><FaStar /><FaStar /><FaStar /></div></div></article>)}</div></section>
        <JourneyMatcher /><HomeExtras />
      </main>
      <Footer />

      <AniAssistant open={assistantOpen} onClose={() => { setAssistantOpen(false); assistantButton.current?.focus(); }} />

      <button ref={assistantButton} aria-expanded={assistantOpen} className="assistant-trigger" onClick={() => setAssistantOpen(true)}><span><FaWandMagicSparkles /></span><b>Ask Ani</b></button>

      {booking && <BookingInquiry destination={booking} initialMonth={travelDate.slice(0, 7)} onClose={() => {
        setBooking(null);
        bookingTrigger.current?.focus({ preventScroll: true });
      }} />}
    </div>
  );
}

export default Home;
