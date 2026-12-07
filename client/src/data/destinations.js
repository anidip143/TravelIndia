import credits from "./credits.json";
import banner from "../assets/images/india-banner.jpg";
import goa from "../assets/images/destinations/goa.jpg";
import manali from "../assets/images/destinations/manali.jpg";
import kerala from "../assets/images/destinations/kerala.jpg";
import jaipur from "../assets/images/destinations/jaipur.jpg";
import darjeeling from "../assets/images/destinations/darjeeling.jpg";
import kashmir from "../assets/images/destinations/kashmir.jpg";

const discoveredImages = {
  rishikesh: "https://images.pexels.com/photos/36579473/pexels-photo-36579473/free-photo-of-bustling-train-station-with-red-passenger-train.jpeg?auto=compress&w=1200",
  varanasi: "https://images.pexels.com/photos/35199147/pexels-photo-35199147/free-photo-of-vibrant-street-art-in-varanasi-india.jpeg?auto=compress&w=1200",
  andaman: "https://images.pexels.com/photos/8840836/pexels-photo-8840836.jpeg?auto=compress&w=1200",
  munnar: "https://images.pexels.com/photos/27880128/pexels-photo-27880128/free-photo-of-a-woman-looking-out-over-a-city-from-a-balcony.jpeg?auto=compress&w=1200",
  ooty: "https://images.pexels.com/photos/37907473/pexels-photo-37907473/free-photo-of-train-station-scene-in-bolpur-india.jpeg?auto=compress&w=1200",
  jaisalmer: "https://images.pexels.com/photos/33448397/pexels-photo-33448397/free-photo-of-elephant-ride-at-amber-fort-jaipur.jpeg?auto=compress&w=1200",
};

import catalog from "./catalog.json";
const images = { goa, manali, kerala, jaipur, darjeeling, kashmir, ...discoveredImages };
export function presentDestination(place) {
  return { ...place, basePrice:place.price, image: place.image || credits[place.name]?.image || images[place.name.toLowerCase()] || banner, price: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(place.price) };
}
export default catalog.map(presentDestination);
