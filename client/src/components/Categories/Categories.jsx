import {
  FaUmbrellaBeach,
  FaMountain,
  FaShoppingBag
} from "react-icons/fa";

import {
  GiTempleGate,
  GiWaterfall,
  GiTigerHead
} from "react-icons/gi";

import { MdMuseum } from "react-icons/md";
import { IoRestaurant } from "react-icons/io5";

import "./Categories.css";
import CategoryCard from "../CategoryCard/CategoryCard";

function Categories() {

    const categories = [
  {
    icon: <FaUmbrellaBeach />,
    title: "Beach"
  },

  {
    icon: <FaMountain />,
    title: "Hill Station"
  },

  {
    icon: <GiTempleGate />,
    title: "Temple"
  },

  {
    icon: <GiTigerHead />,
    title: "Wildlife"
  },

  {
    icon: <MdMuseum />,
    title: "Historical"
  },

  {
    icon: <GiWaterfall />,
    title: "Waterfall"
  },

  {
    icon: <FaShoppingBag />,
    title: "Shopping"
  },

  {
    icon: <IoRestaurant />,
    title: "Food"
  }
];

    return(

        <section className="categories">

            <h1>Explore by Categories</h1>

            <p>
                Discover India's most amazing travel experiences.
            </p>

            <div className="category-grid">

                {
                    categories.map((item,index)=>(

                        <CategoryCard

                            key={index}

                            icon={item.icon}

                            title={item.title}

                        />

                    ))
                }

            </div>

        </section>

    )

}

export default Categories;