import { useMemo, useState } from "react";
import { FaArrowRight, FaBowlFood, FaLocationDot, FaMagnifyingGlass, FaStar } from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import restaurants from "../../data/restaurants";
import "./Restaurants.css";

function Restaurants() {
  const [search, setSearch] = useState(""); const [cuisine, setCuisine] = useState("All");
  const cuisines = ["All", ...new Set(restaurants.map((restaurant) => restaurant.cuisine))];
  const visible = useMemo(() => restaurants.filter((restaurant) => `${restaurant.name} ${restaurant.location} ${restaurant.cuisine}`.toLowerCase().includes(search.toLowerCase()) && (cuisine === "All" || restaurant.cuisine === cuisine)), [search, cuisine]);
  return <div className="taste-page"><Navbar /><main><section className="taste-hero"><div><span><FaBowlFood /> India, one delicious plate at a time</span><h1>Taste the<br /><em>real journey.</em></h1><p>Follow the aromas from landmark kitchens to the unforgettable dishes locals keep coming back for.</p></div><div className="taste-note"><span>“</span><p>Every place tells its story at the table.</p></div></section><section className="taste-content"><div className="taste-heading"><div><small>LOCAL FAVOURITES</small><h2>Table for a<br />great memory.</h2></div><p>Restaurants with a strong sense of place, chosen for the dishes you’ll talk about long after the journey.</p></div><div className="taste-tools"><div className="taste-search"><FaMagnifyingGlass /><input aria-label="Search restaurants" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a restaurant or city" /></div><div className="cuisine-filter">{cuisines.map((item) => <button aria-pressed={cuisine === item} key={item} onClick={() => setCuisine(item)} className={cuisine === item ? "selected" : ""}>{item === "All" ? "All cuisines" : item}</button>)}</div></div><div className="taste-grid">{visible.map((restaurant) => <article className="taste-card" key={restaurant.id}><div className="taste-image"><img loading="lazy" src={restaurant.image} alt={restaurant.name} /><span><FaStar /> {restaurant.rating}</span></div><div className="taste-copy"><small>{restaurant.cuisine}</small><h3>{restaurant.name}</h3><p><FaLocationDot /> {restaurant.location}</p><a href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(restaurant.name + " " + restaurant.location)} target="_blank" rel="noreferrer">Find on Maps <FaArrowRight /></a></div></article>)}</div>{!visible.length && <div className="taste-empty">No tables match that search. Try another cuisine or city.</div>}</section></main><Footer /></div>;
}

export default Restaurants;
