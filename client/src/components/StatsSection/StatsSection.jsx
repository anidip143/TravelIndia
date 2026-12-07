import "./StatsSection.css";
import { useState, useEffect } from "react";
import {
  FaUsers,
  FaMapMarkedAlt,
  FaHotel,
  FaRobot,
} from "react-icons/fa";

function Counter({ end, duration = 2000 }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const increment = end / (duration / 20);

    const timer = setInterval(() => {
      start += increment;

      if (start >= end) {
        start = end;
        clearInterval(timer);
      }

      setCount(Math.floor(start));
    }, 20);

    return () => clearInterval(timer);
  }, [end, duration]);

  return <>{count.toLocaleString()}</>;
}

function StatsSection() {
  return (
    <div className="hero-stats">

      <div className="stat-row">

        <div className="stat-icon">
          <FaUsers />
        </div>

        <div className="stat-info">

          <h3>
            <Counter end={50000} />+
          </h3>

          <p>Happy Travelers</p>

        </div>

      </div>

      <div className="stat-row">

        <div className="stat-icon">
          <FaMapMarkedAlt />
        </div>

        <div className="stat-info">

          <h3>
            <Counter end={500} />+
          </h3>

          <p>Destinations</p>

        </div>

      </div>

      <div className="stat-row">

        <div className="stat-icon">
          <FaHotel />
        </div>

        <div className="stat-info">

          <h3>
            <Counter end={2000} />+
          </h3>

          <p>Luxury Hotels</p>

        </div>

      </div>

      <div className="stat-row">

        <div className="stat-icon">
          <FaRobot />
        </div>

        <div className="stat-info">

          <h3>24/7</h3>

          <p>AI Assistant</p>

        </div>

      </div>

    </div>
  );
}

export default StatsSection;