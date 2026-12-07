import "./SearchBar.css";

import {
  FaLocationDot,
  FaMap,
  FaTags,
  FaMagnifyingGlass,
} from "react-icons/fa6";

function SearchBar() {
  return (
    <section className="search-section">

      <div className="search-container">

        {/* Destination */}

        <div className="search-item">

          <div className="search-icon">
            <FaLocationDot />
          </div>

          <div className="search-content">

            <label>Destination</label>

            <input
              type="text"
              placeholder="Goa, Manali, Jaipur..."
            />

          </div>

        </div>

        <div className="divider"></div>

        {/* State */}

        <div className="search-item">

          <div className="search-icon">
            <FaMap />
          </div>

          <div className="search-content">

            <label>State</label>

            <select>

              <option>Select State</option>

              <option>West Bengal</option>

              <option>Goa</option>

              <option>Kerala</option>

              <option>Rajasthan</option>

              <option>Himachal Pradesh</option>

            </select>

          </div>

        </div>

        <div className="divider"></div>

        {/* Category */}

        <div className="search-item">

          <div className="search-icon">
            <FaTags />
          </div>

          <div className="search-content">

            <label>Category</label>

            <select>

              <option>Select Category</option>

              <option>Adventure</option>

              <option>Nature</option>

              <option>Beach</option>

              <option>Historical</option>

              <option>Luxury</option>

            </select>

          </div>

        </div>

        {/* Search Button */}

        <button className="search-btn">

          <FaMagnifyingGlass />

          <span>Search</span>

        </button>

      </div>

    </section>
  );
}

export default SearchBar;