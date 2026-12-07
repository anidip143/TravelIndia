import { useSearchParams } from "react-router-dom";
import { useState } from "react";
import { FaArrowRight, FaBed, FaLocationDot, FaMagnifyingGlass } from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import hotels from "../../data/hotels";
import "./Hotels.css";

function Hotels() {
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") || "");
  const visibleHotels = hotels.filter((hotel) => `${hotel.name} ${hotel.location}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="stays-page"><Navbar /><main><section className="stays-hero"><div><span><FaBed /> Rest beautifully</span><h1>Stays with a<br /><em>sense of place.</em></h1><p>Thoughtful rooms, remarkable settings, and the kind of welcome you remember.</p></div><div className="stays-stat"><strong>{hotels.length}</strong><span>signature stays<br />to begin with</span></div></section><section className="stays-content"><div className="stays-heading"><div><small>THE STAY COLLECTION</small><h2>Arrive somewhere<br />worth staying for.</h2></div><div className="stays-search"><FaMagnifyingGlass /><input aria-label="Search stays" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a city or hotel" /></div></div><div className="stays-grid">{visibleHotels.map((hotel) => <article className="stay-card" key={hotel.id}><div className="stay-image"><img loading="lazy" src={hotel.image} alt={hotel.name} /></div><div className="stay-copy"><small><FaLocationDot /> {hotel.location}</small><h3>{hotel.name}</h3><p>Refined comfort and a location that brings the destination closer.</p><div><strong>Est. {hotel.price}</strong><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(hotel.name + " " + hotel.location)} target="_blank" rel="noreferrer" aria-label={"Find " + hotel.name + " on Maps"}><FaArrowRight /></a></div></div></article>)}</div>{!visibleHotels.length && <div className="stays-empty">No stays match that search. Try a city or hotel name.</div>}</section></main><Footer /></div>;
}

export default Hotels;
