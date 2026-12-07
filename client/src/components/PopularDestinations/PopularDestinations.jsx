import "./PopularDestinations.css";
import DestinationCard from "../DestinationCard/DestinationCard";

import goa from "../../assets/images/destinations/goa.jpg";
import darjeeling from "../../assets/images/destinations/darjeeling.jpg";
import jaipur from "../../assets/images/destinations/jaipur.jpg";
import manali from "../../assets/images/destinations/manali.jpg";
import kerala from "../../assets/images/destinations/kerala.jpg";
import kashmir from "../../assets/images/destinations/kashmir.jpg";

function PopularDestinations() {

  const destinations = [

  {
    id: 1,
    image: goa,
    name: "Goa",
    location: "Goa",
    rating: 4.8,
    price: "₹4,999",
    description: "Golden beaches and exciting nightlife."
  },

  {
    id: 2,
    image: manali,
    name: "Manali",
    location: "Himachal Pradesh",
    rating: 4.7,
    price: "₹6,999",
    description: "Snow mountains and adventure sports."
  },

  {
    id: 3,
    image: kerala,
    name: "Kerala",
    location: "Kerala",
    rating: 4.9,
    price: "₹5,999",
    description: "God's Own Country."
  },

  {
    id: 4,
    image: jaipur,
    name: "Jaipur",
    location: "Rajasthan",
    rating: 4.6,
    price: "₹6,299",
    description: "The Pink City."
  },

  {
    id: 5,
    image: darjeeling,
    name: "Darjeeling",
    location: "West Bengal",
    rating: 4.7,
    price: "₹5,499",
    description: "Queen of Hills with tea gardens."
  },

  {
    id: 6,
    image: kashmir,
    name: "Kashmir",
    location: "Jammu & Kashmir",
    rating: 4.9,
    price: "₹7,999",
    description: "Paradise on Earth."
  }

  ];

  return (

    <section className="popular">

      <div className="popular-title">

        <span>
          ✨ EXPLORE INDIA
        </span>

        <h2>
          Popular Destinations
        </h2>

        <p>
          Discover India's most breathtaking destinations
          carefully selected for unforgettable experiences.
        </p>

      </div>

      <div className="destination-grid">

        {destinations.map((place)=>(

          <DestinationCard

            key={place.id}

            id={place.id}

            image={place.image}

            name={place.name}

            location={place.location}

            rating={place.rating}

            description={place.description}

            price={place.price}

          />

        ))}

      </div>

    </section>

  );

}

export default PopularDestinations;