import { useLocation } from "react-router-dom";
import Library from "./Library";
import "./Workspace.css";
import { FaCompass, FaWandMagicSparkles } from "react-icons/fa6";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import AITripForm from "../../components/AITripForm/AITripForm";
import "./TripPlanner.css";

function TripPlanner() {
  const location = useLocation();
  return (
    <div className="planner-page">
      <Navbar />
      <main>
        <section className="planner-hero">
          <div className="planner-hero-copy">
            <span className="planner-eyebrow"><FaWandMagicSparkles /> Ask Ani · your AI travel designer</span>
            <h1>A beautiful trip,<br /><em>thoughtfully yours.</em></h1>
            <p>Build a private itinerary or tell Ani how you want to travel and receive a personal India itinerary with a pace, budget and local moments that fit.</p>
            <div className="planner-hero-proof"><span><FaWandMagicSparkles /> Smart suggestions</span><span><FaCompass /> Built around you</span></div>
          </div>
          <div className="planner-hero-card" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <span className="hero-card-icon"><FaCompass /></span>
            <strong>From idea<br />to itinerary.</strong>
            <small>Destination, pace, stay and flavours—woven into one considered plan.</small>
          </div>
        </section>
        <Library key={location.search} /><section id="ani" className="planner-workspace"><AITripForm /></section>
      </main>
      <Footer />
    </div>
  );
}

export default TripPlanner;
