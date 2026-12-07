import "./HotelCard.css";

function HotelCard({ image, name, price, location }) {
  return (
    <div className="hotel-card">

      <img src={image} alt={name} />

      <div className="hotel-content">

        <h3>{name}</h3>

        <p className="price">{price}</p>

        <p className="rating">★★★★★</p>

        <p className="location">📍 {location}</p>

        <button>Book Now</button>

      </div>

    </div>
  );
}

export default HotelCard;