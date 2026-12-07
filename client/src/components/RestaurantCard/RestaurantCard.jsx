import "./RestaurantCard.css";

import {
  FaStar,
  FaLocationDot,
  FaArrowRight
} from "react-icons/fa6";

function RestaurantCard({
  image,
  name,
  cuisine,
  location,
  rating,
}) {
  return (
    <div className="restaurant-card">

      <div className="restaurant-image">

        <img src={image} alt={name} />

        <div className="restaurant-rating">
          <FaStar />
          {rating}
        </div>

      </div>

      <div className="restaurant-content">

        <h3>{name}</h3>

        <div className="location">
          <FaLocationDot />
          <span>{location}</span>
        </div>

        <div className="cuisine">
          {cuisine}
        </div>

        <button>
          View Details
          <FaArrowRight />
        </button>

      </div>

    </div>
  );
}

export default RestaurantCard;