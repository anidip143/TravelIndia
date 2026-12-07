import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaArrowRight, FaCompass, FaLocationDot, FaMagnifyingGlass, FaSliders, FaStar } from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import { useResource } from "../../services/planner";
import { LoadState } from "../TripPlanner/Library";
import { presentDestination } from "../../data/destinations";
import heroImage from "../../assets/images/india-banner.jpg";
import "./Explore.css";

function Explore() {
  const [searchParams, setParams] = useSearchParams();
  const resource = useResource("/api/destinations");
  const destinations = useMemo(() => (resource.data?.destinations || []).map(presentDestination), [resource.data]);
  const search = searchParams.get("q") || ""; const category = searchParams.get("category") || "All"; const state = searchParams.get("state") || "All";
  function filter(key,value) { const next = new URLSearchParams(searchParams); if(key!=="page")next.delete("page"); if (value && value !== "All") next.set(key,value); else next.delete(key); setParams(next,{replace:true}); }
   const filtered = useMemo(() => destinations.filter((item) => (`${item.name} ${item.location} ${item.category}`.toLowerCase().includes(search.toLowerCase())) && (category === "All" || item.category === category) && (state === "All" || item.state === state)), [destinations, search, category, state]);
  const [position,setPosition]=useState(null),[locationStatus,setLocationStatus]=useState("");
  const distance=p=>{ const rad=Math.PI/180;const [lat,lon]=p.coordinates;return Math.sin((lat-position[0])*rad/2)**2+Math.cos(lat*rad)*Math.cos(position[0]*rad)*Math.sin((lon-position[1])*rad/2)**2; };
  function nearby(){if(!navigator.geolocation){setLocationStatus("Location unavailable in this browser.");return;}setLocationStatus("Finding your location…");navigator.geolocation.getCurrentPosition(p=>{setPosition([p.coords.latitude,p.coords.longitude]);filter("sort","nearby");setLocationStatus("Sorted by distance from your approximate position.");},()=>setLocationStatus("Location unavailable. Choose another sort option."),{timeout:10000});}
  const requestedSort = searchParams.get("sort");
  const sort = requestedSort === "price" || (requestedSort === "nearby" && position) ? requestedSort : "name";
  const results = [...filtered].sort((a,b)=>sort==="nearby"&&position?distance(a)-distance(b):sort==="price"?a.basePrice-b.basePrice:a.name.localeCompare(b.name));
  const pages=Math.max(1,Math.ceil(results.length/9)),page=Math.max(1,Math.min(pages,Math.floor(Number(searchParams.get("page")))||1));
  const states = ["All", ...new Set(destinations.map((item) => item.state))]; const categories = ["All", ...new Set(destinations.map((item) => item.category))];
  return <div className="explore-page"><Navbar /><main><section className="explore-hero-modern" style={{ backgroundImage: `url(${heroImage})` }}><div><span><FaCompass /> Beyond the obvious</span><h1>Follow your<br /><em>curiosity.</em></h1><p>Choose a place, follow a feeling, and let the rest of India unfold.</p></div></section><section className="explore-content"><div className="explore-intro"><div><span className="explore-label">DESTINATION COLLECTION</span><h2>Every corner has<br />a story to tell.</h2></div><p>Browse our handpicked escapes, from coastlines with character to quiet mountain towns.</p></div><div className="destination-controls"><div className="destination-search"><FaMagnifyingGlass /><input value={search} aria-label="Search destinations" onChange={(event) => filter("q",event.target.value)} placeholder="Search places and experiences" /></div><div className="select-control"><FaSliders /><select value={state} onChange={(event) => filter("state",event.target.value)} aria-label="Filter by state">{states.map((option) => <option key={option} value={option}>{option === "All" ? "All regions" : option}</option>)}</select></div></div><label>Sort destinations <select value={sort} onChange={e=>filter("sort",e.target.value)}><option value="name">Name</option>{position&&<option value="nearby">Nearby</option>}<option value="price">Lowest estimated price</option></select></label> <button onClick={nearby}>Explore near me</button><span role="status">{locationStatus}</span><div className="category-tabs">{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} aria-pressed={category === item} onClick={() => filter("category",item)}>{item === "All" ? "All escapes" : item}</button>)}</div>{!resource.data && <LoadState resource={resource} />}<p className="results-count">{results.length} {results.length === 1 ? "escape" : "escapes"} to discover</p><div className="modern-destination-grid">{results.slice((page-1)*9,page*9).map((item) => <article className="modern-destination" key={item.id}><div className="modern-destination-image"><img loading="lazy" src={item.image} alt={item.name} /><span><FaStar /> {item.rating}</span></div><div className="modern-destination-copy"><small><FaLocationDot /> {item.location}</small><h3>{item.name}</h3><p>{item.description}</p><div><strong>From {item.price}</strong><Link to={"/destination/" + item.id + (searchParams.has("date") ? "?date=" + encodeURIComponent(searchParams.get("date")) : "")}>Explore <FaArrowRight /></Link></div></div></article>)}</div>{pages>1 && <nav className="category-tabs" aria-label="Destination pages">{Array.from({length:pages},(_,i)=><button key={i} aria-current={page===i+1?"page":undefined} onClick={()=>filter("page",String(i+1))}>{i+1}</button>)}</nav>}{resource.data && !results.length && <div className="explore-empty"><FaCompass /><h3>No journeys found yet</h3><p>Try clearing a filter or searching a different place.</p><button onClick={() => { setParams({}); }}>Clear filters</button></div>}</section></main><Footer /></div>;
}

export default Explore;
