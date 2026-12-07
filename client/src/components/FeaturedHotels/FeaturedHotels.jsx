import "./FeaturedHotels.css";

import HotelCard from "../HotelCard/HotelCard";
import hotels from "../../data/hotels";

function FeaturedHotels() {
  return (
    <section className="featured-hotels">

      <h1>Featured Hotels</h1>

      <p>Find the best hotels for your next trip.</p>

      <div className="hotel-grid">

        {hotels.map((hotel) => (

          <HotelCard
            key={hotel.id}
            image={hotel.image}
            name={hotel.name}
            price={hotel.price}
            location={hotel.location}
          />

        ))}

      </div>

    </section>
  );
}

export default FeaturedHotels;