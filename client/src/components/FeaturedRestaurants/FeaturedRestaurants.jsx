import "./FeaturedRestaurants.css";

import RestaurantCard from "../RestaurantCard/RestaurantCard";
import restaurants from "../../data/restaurants";

function FeaturedRestaurants() {
  return (
    <section className="featured-restaurants">

      <h1>Popular Restaurants</h1>

      <p>
        Taste India's most famous cuisines.
      </p>

      <div className="restaurant-grid">

        {restaurants.map((restaurant) => (

          <RestaurantCard
            key={restaurant.id}
            image={restaurant.image}
            name={restaurant.name}
            cuisine={restaurant.cuisine}
            location={restaurant.location}
            rating={restaurant.rating}
          />

        ))}

      </div>

    </section>
  );
}

export default FeaturedRestaurants;