import "./DestinationCard.css";

import {
  FaStar,
  FaLocationDot,
  FaArrowRight,
} from "react-icons/fa6";

import { useNavigate } from "react-router-dom";

function DestinationCard({

  id,
  image,
  name,
  location,
  description,
  rating,
  price,

}) {

  const navigate = useNavigate();

  const handleExplore = () => {

    // Scroll to top BEFORE navigation
    window.scrollTo(0, 0);

    // Navigate
    navigate(`/destination/${id}`);

  };

  return (

    <div className="destination-card">

      <div className="destination-image">

        <img
          src={image}
          alt={name}
        />

        <div className="image-overlay"></div>

        <div className="destination-rating">

          <FaStar />

          <span>{rating}</span>

        </div>

      </div>

      <div className="destination-content">

        <div className="destination-location">

          <FaLocationDot />

          <span>{location}</span>

        </div>

        <h3>{name}</h3>

        <p className="destination-description">

          {description}

        </p>

        <div className="destination-footer">

          <div className="destination-price">

            <small>Starting From</small>

            <h4>{price}</h4>

          </div>

          <button onClick={handleExplore}>

            Explore

            <FaArrowRight />

          </button>

        </div>

      </div>

    </div>

  );

}

export default DestinationCard;