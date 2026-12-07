import TripMap from "../../components/Map/Map";
import {usePlaces} from "../../services/usePlaces";
import { Favorite, LoadState } from "../TripPlanner/Library";
import { useResource } from "../../services/planner";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  FaArrowRight,
  FaCalendarDays,
  FaCheck,
  FaCircleInfo,
  FaCloudSun,
  FaLocationDot,
  FaMapLocationDot,
  FaPlay,
  FaStar,
  FaSuitcase,
  FaUtensils,
} from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import { presentDestination } from "../../data/destinations";
import hotels from "../../data/hotels";
import restaurants from "../../data/restaurants";
import "./DestinationDetails.css";

const destinationVideos = {
  Goa: "https://videos.pexels.com/video-files/15455610/15455610-hd_1280_720_30fps.mp4",
  Kashmir: "https://videos.pexels.com/video-files/37975721/16114813_1280_720_30fps.mp4",
  Manali: "https://videos.pexels.com/video-files/26607786/11972614_1280_720_60fps.mp4",
  Kerala: "https://videos.pexels.com/video-files/35097635/14868724_1280_720_25fps.mp4",
  Jaipur: "https://videos.pexels.com/video-files/18983876/18983876-hd_1280_720_25fps.mp4",
  Darjeeling: "https://videos.pexels.com/video-files/5037971/5037971-hd_1280_720_30fps.mp4",
  Rishikesh: "https://videos.pexels.com/video-files/30215758/12954363_1280_720_30fps.mp4",
  Varanasi: "https://videos.pexels.com/video-files/16668740/16668740-hd_1280_720_24fps.mp4",
  Andaman: "https://videos.pexels.com/video-files/28828320/12487750_1280_720_24fps.mp4",
  Munnar: "https://videos.pexels.com/video-files/38253161/16242441_1280_720_60fps.mp4",
  Ooty: "https://videos.pexels.com/video-files/37465877/15869378_1280_720_30fps.mp4",
  Jaisalmer: "https://videos.pexels.com/video-files/37092098/15713183_1280_720_30fps.mp4",
};

const weatherByCategory = {
  Beach: { temperature: "28°C", label: "Warm & breezy", note: "Ideal for sunsets and water time" },
  Adventure: { temperature: "17°C", label: "Fresh mountain air", note: "Carry layers for changing weather" },
  Backwaters: { temperature: "26°C", label: "Tropical & calm", note: "Best enjoyed on slow, sunny days" },
  Historical: { temperature: "23°C", label: "Golden & pleasant", note: "Comfortable for all-day exploring" },
  "Hill Station": { temperature: "16°C", label: "Cool & misty", note: "Early mornings are especially magical" },
};

const getPriceNumber = (price) => Number(String(price).replace(/[^0-9]/g, "")) || 5000;

function DestinationDetails() {
  const destinations=usePlaces();
  const { id } = useParams();
  const [params] = useSearchParams();
  const resource = useResource("/api/destinations/" + encodeURIComponent(id));
  const destination = resource.data && presentDestination({ ...destinations.find(item => item.id === Number(id)), ...resource.data.destination });
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const [loadVideo, setLoadVideo] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const shouldSaveData = connection?.saveData || ["slow-2g", "2g"].includes(connection?.effectiveType);
    setVideoUnavailable(Boolean(shouldSaveData));
    setVideoReady(false);
    setLoadVideo(false);

    if (shouldSaveData) return undefined;

    setLoadVideo(true);
    return undefined;
  }, [destination?.id]);

  if (!destination) {
    return (
      <>
        <Navbar />
        <main className="missing-destination">
          <FaLocationDot />
          <h1>Destination guide</h1>
          <LoadState resource={resource} />
          <Link to="/explore">Explore destinations <FaArrowRight /></Link>
        </main>
        <Footer />
      </>
    );
  }

  const weather = weatherByCategory[destination.category] || weatherByCategory["Hill Station"];
  const price = getPriceNumber(destination.price);
  const nearbyHotels = hotels.filter(h => [destination.name, destination.location].includes(h.location)).slice(0, 3);
  const nearbyRestaurants = restaurants.filter(r => [destination.name, destination.location].includes(r.location)).slice(0, 3);
  const gallery = [destination.image, ...nearbyHotels.slice(0, 2).map((hotel) => hotel.image), ...nearbyRestaurants.slice(0, 1).map((restaurant) => restaurant.image)];
  const similar = destinations.filter((item) => item.id !== destination.id && item.category === destination.category).concat(destinations.filter((item) => item.id !== destination.id && item.category !== destination.category)).slice(0, 3);
  const mapQuery = encodeURIComponent(`${destination.name}, ${destination.location}, India`);

  const scrollToExperience = () => document.getElementById("experience")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="destination-details-page">
      <Navbar />
      <main>
        <section className="destination-video-hero" style={{ backgroundImage: `url(${destination.image})` }}>
          {destinationVideos[destination.name] && loadVideo && !videoUnavailable && (
            <video
              className={`destination-hero-video ${videoReady ? "is-ready" : ""}`}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster={destination.image}
              onLoadedData={() => setVideoReady(true)}
              onError={() => setVideoUnavailable(true)}
            >
              <source src={destinationVideos[destination.name]} type="video/mp4" />
            </video>
          )}
          <div className="video-gradient" />
          <div className="detail-hero-content">
            <div className="detail-breadcrumb detail-animate-left"><Link to="/explore">Discover India</Link><span>/</span>{destination.name}</div>
            <div className="detail-hero-copy detail-animate-left">
              <span className="detail-rating"><FaStar /> {destination.rating} sample rating</span>
              <h1>{destination.name}</h1>
              <p><FaLocationDot /> {destination.location}, India <i /> <FaCalendarDays /> Best time: {destination.bestTime}</p>
              <div className="detail-hero-actions">
                <button type="button" onClick={scrollToExperience}><FaPlay /> Explore {destination.name}</button>
                <Link to={`/trip-planner?destination=${encodeURIComponent(destination.name)}` + (params.has("date") ? "&date=" + encodeURIComponent(params.get("date")) : "")}>Plan this trip <FaArrowRight /></Link><Favorite id={destination.id} />
              </div>
            </div>
            <button type="button" className="scroll-cue" onClick={scrollToExperience} aria-label="Scroll to destination guide"><span>Scroll to explore</span><b /></button>
          </div>
        </section>

        <section className="destination-overview" id="experience">
          <div className="section-label"><FaCircleInfo /> The essential guide</div>
          <div className="overview-grid">
            <article className="about-card reveal-card">
              <span>ABOUT {destination.name.toUpperCase()}</span>
              <h2>Find your own rhythm in <em>{destination.name}.</em></h2>
              <p>{destination.description}</p>
              <div className="about-points"><b><FaCheck /> Curated local moments</b><b><FaCheck /> Flexible, easy planning</b><b><FaCheck /> Memorable stays & flavours</b></div>
            </article>
            <aside className="weather-card reveal-card">
              <div><FaCloudSun /><span>SEASON SNAPSHOT</span></div>
              <strong>{weather.temperature}</strong>
              <h3>{weather.label}</h3>
              <p>{weather.note}</p>
              <small>Illustrative seasonal estimate for {destination.bestTime}</small>
            </aside>
          </div>

          <div className="section-heading"><div><span>MAKE IT YOURS</span><h2>Things that belong on your list.</h2></div><p>Pick a pace that feels like you, then let the place surprise you.</p></div>
          <p>{destination.duration} suggested days · {destination.food}</p><p>{destination.transport}</p><p>{destination.stay}</p><Link to={"/booking?destination="+id}>Book a demo trip</Link><div className="activity-grid">
            {destination.thingsToDo.map((item, index) => <article className="activity-card reveal-card" key={item}><b>0{index + 1}</b><h3>{item}</h3><span><FaArrowRight /></span></article>)}
          </div>

          <section className="travel-tip reveal-card">
            <span><FaSuitcase /></span><div><small>LOCAL KNOW-HOW</small><h3>One useful tip before you go.</h3><p>{destination.travelTips}</p></div>
          </section>
        </section>

        <section className="destination-dark-section">
          <div className="dark-section-inner">
            <div className="section-heading light-heading"><div><span>REST WELL</span><h2>Stay close to the story.</h2></div><Link to="/hotels">See all stays <FaArrowRight /></Link></div>
            <div className="place-card-grid">
              {!nearbyHotels.length && <p>Explore the stay collection for more options across India.</p>}{nearbyHotels.map((hotel) => <article className="place-card reveal-card" key={hotel.id}><img src={hotel.image} alt={hotel.name} /><div><span><FaLocationDot /> {hotel.location}</span><h3>{hotel.name}</h3><p>{hotel.price}</p><Link to={"/hotels?q=" + encodeURIComponent(hotel.name)}>View stay <FaArrowRight /></Link></div></article>)}
            </div>
          </div>
        </section>

        <section className="destination-overview food-section">
          <div className="section-heading"><div><span>TASTE THE PLACE</span><h2>Flavours worth travelling for.</h2></div><Link to="/restaurants">Explore dining <FaArrowRight /></Link></div>
          <div className="place-card-grid food-card-grid">
            {!nearbyRestaurants.length && <p>Explore the dining collection for more places across India.</p>}{nearbyRestaurants.map((restaurant) => <article className="food-card reveal-card" key={restaurant.id}><img src={restaurant.image} alt={restaurant.name} /><div><span><FaUtensils /> {restaurant.cuisine}</span><h3>{restaurant.name}</h3><p><FaStar /> {restaurant.rating} &nbsp;·&nbsp; {restaurant.location}</p></div></article>)}
          </div>

          <div className="destination-utility-grid">
            <article className="map-card reveal-card"><div className="map-copy"><span><FaMapLocationDot /> MAP IT OUT</span><h2>Your {destination.name} starting point.</h2><p>Open the area in Google Maps and shape your route around the places that excite you.</p><a href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`} target="_blank" rel="noreferrer">Open Google Maps <FaArrowRight /></a></div><TripMap key={id} latitude={destination.coordinates[0]} longitude={destination.coordinates[1]} stops={[destination,...(destination.landmark?[{...destination.landmark,id:"landmark"}]:[])]}/></article>
            <article className="cost-card reveal-card"><span>ESTIMATED TRIP COST</span><h2>From ₹{price.toLocaleString("en-IN")}</h2><p>per traveller · 3 nights</p><div><b>Stay <i>₹{Math.round(price * 0.42).toLocaleString("en-IN")}</i></b><b>Experiences <i>₹{Math.round(price * 0.28).toLocaleString("en-IN")}</i></b><b>Food & local travel <i>₹{Math.round(price * 0.3).toLocaleString("en-IN")}</i></b></div><Link to={`/trip-planner?destination=${encodeURIComponent(destination.name)}` + (params.has("date") ? "&date=" + encodeURIComponent(params.get("date")) : "")}>Build my itinerary <FaArrowRight /></Link></article>
          </div>
        </section>

        <section className="gallery-section"><div className="section-heading"><div><span>POSTCARDS IN WAITING</span><h2>A glimpse of {destination.name}.</h2></div><p>Save the feeling. Make it your own.</p></div><div className="destination-gallery">{gallery.map((image, index) => <img className={`gallery-image gallery-image-${index + 1}`} src={image} alt={index===0?destination.name:"Nearby stay or dining inspiration"} key={`${image}-${index}`} />)}</div></section>

        <section className="similar-section">
          <div className="section-heading"><div><span>KEEP DISCOVERING</span><h2>Where to wander next.</h2></div><Link to="/explore">View all destinations <FaArrowRight /></Link></div>
          <div className="similar-grid">{similar.map((item) => <Link className="similar-card reveal-card" to={`/destination/${item.id}`} key={item.id}><img src={item.image} alt={item.name} /><div><span>{item.category}</span><h3>{item.name}</h3><p><FaLocationDot /> {item.location}</p></div></Link>)}</div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export default DestinationDetails;
