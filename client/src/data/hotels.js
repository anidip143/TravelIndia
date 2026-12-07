import hotel1 from "../assets/images/hotels/taj-lake-palace.jpg";
import hotel2 from "../assets/images/hotels/the-oberoi.jpg";
import hotel3 from "../assets/images/hotels/ic.jpg";
import hotel4 from "../assets/images/hotels/taj.jpg";
import hotel5 from "../assets/images/hotels/leela-palace.jpg";
import hotel6 from "../assets/images/hotels/radisson.jpg";

const discoveredHotelImages = [
  "https://images.pexels.com/photos/33803734/pexels-photo-33803734/free-photo-of-elegant-heritage-hotel-corridor-in-bikaner.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/33658226/pexels-photo-33658226/free-photo-of-elegant-courtyard-at-suryagarh-jaisalmer.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/32261188/pexels-photo-32261188/free-photo-of-the-iconic-taj-mahal-palace-hotel-in-mumbai.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/33726143/pexels-photo-33726143/free-photo-of-luxury-heritage-hotel-courtyard-in-jaisalmer.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/33803739/pexels-photo-33803739/free-photo-of-elegant-heritage-hotel-lobby-in-bikaner-india.jpeg?auto=compress&w=1200",
  "https://images.pexels.com/photos/34496708/pexels-photo-34496708/free-photo-of-elegant-hotel-corridor-with-stylish-lighting.jpeg?auto=compress&w=1200",
];

const hotels = [
  {
    id: 1,
    image: hotel1,
    name: "Taj Lake Palace",
    price: "₹4500 / night",
    location: "Udaipur",
  },
  {
    id: 2,
    image: hotel2,
    name: "The Oberoi",
    price: "₹5200 / night",
    location: "New Delhi",
  },
  {
    id: 3,
    image: hotel3,
    name: "ITC Grand",
    price: "₹4800 / night",
    location: "Chennai",
  },
  {
    id: 4,
    image: hotel4,
    name: "Taj Resort",
    price: "₹3900 / night",
    location: "Goa",
  },
  {
    id: 5,
    image: hotel5,
    name: "The Leela Palace",
    price: "₹6000 / night",
    location: "Bengaluru",
  },
  {
    id: 6,
    image: hotel6,
    name: "Radisson Blu",
    price: "₹4300 / night",
    location: "Jaipur",
  },
  {
    id: 7,
    image: discoveredHotelImages[0],
    name: "Wildflower Hall",
    price: "₹12,500 / night",
    location: "Shimla",
  },
  {
    id: 8,
    image: discoveredHotelImages[1],
    name: "Kumarakom Lake Resort",
    price: "₹10,800 / night",
    location: "Kerala",
  },
  {
    id: 9,
    image: discoveredHotelImages[2],
    name: "Taj Falaknuma Palace",
    price: "₹18,000 / night",
    location: "Hyderabad",
  },
  {
    id: 10,
    image: discoveredHotelImages[3],
    name: "The Tamara Coorg",
    price: "₹9,400 / night",
    location: "Coorg",
  },
  {
    id: 11,
    image: discoveredHotelImages[4],
    name: "The Khyber Himalayan",
    price: "₹15,500 / night",
    location: "Gulmarg",
  },
  {
    id: 12,
    image: discoveredHotelImages[5],
    name: "The Oberoi Amarvilas",
    price: "₹16,200 / night",
    location: "Agra",
  },
];

export default hotels;
