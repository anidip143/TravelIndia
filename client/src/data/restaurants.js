import restaurant1 from "../assets/images/restaurants/peter-cat.jpg";
import restaurant2 from "../assets/images/restaurants/bukhara.jpg";
import restaurant3 from "../assets/images/restaurants/paragon.jpg";
import restaurant4 from "../assets/images/restaurants/m.jpg";
import restaurant5 from "../assets/images/restaurants/britannia.jpg";
import restaurant6 from "../assets/images/restaurants/karims.jpg";

const discoveredRestaurantImages = [
  "https://images.pexels.com/photos/36388454/pexels-photo-36388454/free-photo-of-traditional-indian-plate-with-puri-and-chole.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/11682503/pexels-photo-11682503.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/8625953/pexels-photo-8625953.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/36857138/pexels-photo-36857138/free-photo-of-delicious-gourmet-meal-with-orange-beverage.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/31537385/pexels-photo-31537385/free-photo-of-delicious-biryani-with-boiled-egg-served-on-table.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/28909537/pexels-photo-28909537/free-photo-of-delicious-biryani-and-manchurian-dish-close-up.jpeg?auto=compress&w=1200",
];

const restaurants = [
  {
    id: 1,
    image: restaurant1,
    name: "Peter Cat",
    cuisine: "North Indian",
    location: "Kolkata",
    rating: "4.8",
  },
  {
    id: 2,
    image: restaurant2,
    name: "Bukhara",
    cuisine: "Mughlai",
    location: "New Delhi",
    rating: "4.9",
  },
  {
    id: 3,
    image: restaurant3,
    name: "Paragon",
    cuisine: "Kerala",
    location: "Kozhikode",
    rating: "4.8",
  },
  {
    id: 4,
    image: restaurant4,
    name: "MTR",
    cuisine: "South Indian",
    location: "Bengaluru",
    rating: "4.7",
  },
  {
    id: 5,
    image: restaurant5,
    name: "Britannia",
    cuisine: "Parsi",
    location: "Mumbai",
    rating: "4.7",
  },
  {
    id: 6,
    image: restaurant6,
    name: "Karim's",
    cuisine: "Mughlai",
    location: "Delhi",
    rating: "4.8",
  },
  {
    id: 7,
    image: discoveredRestaurantImages[0],
    name: "Kosha Mangsho House",
    cuisine: "Bengali",
    location: "Kolkata",
    rating: "4.7",
  },
  {
    id: 8,
    image: discoveredRestaurantImages[1],
    name: "Indian Accent",
    cuisine: "Contemporary Indian",
    location: "New Delhi",
    rating: "4.9",
  },
  {
    id: 9,
    image: discoveredRestaurantImages[2],
    name: "Karavalli",
    cuisine: "Coastal Indian",
    location: "Bengaluru",
    rating: "4.8",
  },
  {
    id: 10,
    image: discoveredRestaurantImages[3],
    name: "Murugan Idli Shop",
    cuisine: "South Indian",
    location: "Chennai",
    rating: "4.7",
  },
  {
    id: 11,
    image: discoveredRestaurantImages[4],
    name: "The Bombay Canteen",
    cuisine: "Modern Indian",
    location: "Mumbai",
    rating: "4.8",
  },
  {
    id: 12,
    image: discoveredRestaurantImages[5],
    name: "Bomras",
    cuisine: "Asian",
    location: "Goa",
    rating: "4.7",
  },
];

export default restaurants;
