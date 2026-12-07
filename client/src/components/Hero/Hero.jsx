import "./Hero.css";
import heroImage from "../../assets/images/india-banner.jpg";
import StatsSection from "../StatsSection/StatsSection";

function Hero() {
  return (
    <section
      className="hero"
      style={{ backgroundImage: `url(${heroImage})` }}
    >
      <div className="overlay">

        <div className="hero-container">

          {/* LEFT SIDE */}
          <div className="hero-left">

            <span className="hero-badge">
              ✨ AI Powered Travel Planner
            </span>

            <h1>
              Explore
              <br />
              Incredible India
            </h1>

            <p>
              Discover breathtaking destinations, luxury hotels,
              authentic restaurants and generate your perfect trip
              itinerary in seconds.
            </p>

            <div className="hero-buttons">

              <button className="explore-btn">
                Explore Now
              </button>

              <button className="planner-btn">
                Plan My Trip
              </button>

            </div>

          </div>

          {/* RIGHT SIDE */}
          <div className="hero-right">
            <StatsSection />
          </div>

        </div>

        {/* Bottom Center */}
        <div className="hero-explore-more">

          <span className="explore-small">
            START YOUR JOURNEY
          </span>

          <h3>
            Explore More
          </h3>

          <p>
            Scroll down and discover India's best destinations
          </p>

        </div>

      </div>
    </section>
  );
}

export default Hero;