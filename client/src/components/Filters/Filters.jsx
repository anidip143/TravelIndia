import "./Filters.css";
import { FaSearch } from "react-icons/fa";

function Filters({
  search,
  setSearch,
  selectedState,
  setSelectedState,
  selectedCategory,
  setSelectedCategory
}) {

  return (

    <section className="filters">

      <div className="filters-container">

        <h2>Find Your Perfect Destination</h2>

        <p>Search and filter destinations across India.</p>

        <div className="search-box">

          <FaSearch className="search-icon"/>

          <input
            type="text"
            placeholder="Search destination..."
            value={search}
            onChange={(e)=>setSearch(e.target.value)}
          />

        </div>

        <div className="filter-row">

          <select
            value={selectedState}
            onChange={(e)=>setSelectedState(e.target.value)}
          >

            <option value="All">All States</option>

            <option value="Goa">Goa</option>

            <option value="Kerala">Kerala</option>

            <option value="West Bengal">West Bengal</option>

            <option value="Rajasthan">Rajasthan</option>

            <option value="Jammu & Kashmir">
              Jammu & Kashmir
            </option>

            <option value="Himachal Pradesh">
              Himachal Pradesh
            </option>

          </select>

          <select
            value={selectedCategory}
            onChange={(e)=>setSelectedCategory(e.target.value)}
          >

            <option value="All">
              All Categories
            </option>

            <option value="Beach">Beach</option>

            <option value="Hill Station">
              Hill Station
            </option>

            <option value="Historical">
              Historical
            </option>

            <option value="Adventure">
              Adventure
            </option>

            <option value="Backwaters">
              Backwaters
            </option>

          </select>

        </div>

      </div>

    </section>

  );

}

export default Filters;