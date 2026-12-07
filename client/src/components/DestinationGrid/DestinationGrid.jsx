import "./DestinationGrid.css";
import DestinationCard from "../DestinationCard/DestinationCard";
import destinations from "../../data/destinations";

function DestinationGrid({
  search,
  selectedState,
  selectedCategory,
  currentPage,
  setCurrentPage,
}) {

  const filteredDestinations = destinations.filter((destination) => {

    const matchSearch =
      destination.name
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchState =
      selectedState === "All" ||
      destination.state === selectedState;

    const matchCategory =
      selectedCategory === "All" ||
      destination.category === selectedCategory;

    return (
      matchSearch &&
      matchState &&
      matchCategory
    );

  });

  const destinationsPerPage = 6;

  const totalPages = Math.ceil(
    filteredDestinations.length / destinationsPerPage
  );

  const startIndex =
    (currentPage - 1) * destinationsPerPage;

  const currentDestinations =
    filteredDestinations.slice(
      startIndex,
      startIndex + destinationsPerPage
    );

  return (

    <section className="destination-grid-section">

      <div className="destination-grid-container">

        {currentDestinations.length > 0 ? (

          currentDestinations.map((destination) => (

            <DestinationCard

              key={destination.id}

              id={destination.id}

              image={destination.image}

              name={destination.name}

              location={destination.location}

              rating={destination.rating}

              description={destination.description}

              price={destination.price}

            />

          ))

        ) : (

          <h2 className="no-results">

            No destinations found.

          </h2>

        )}

      </div>

      {totalPages > 1 && (

        <div className="pagination">

          <button

            disabled={currentPage === 1}

            onClick={() =>
              setCurrentPage(currentPage - 1)
            }

          >

            ◀ Previous

          </button>

          {[...Array(totalPages)].map((_, index) => (

            <button

              key={index}

              className={
                currentPage === index + 1
                  ? "active-page"
                  : ""
              }

              onClick={() =>
                setCurrentPage(index + 1)
              }

            >

              {index + 1}

            </button>

          ))}

          <button

            disabled={
              currentPage === totalPages
            }

            onClick={() =>
              setCurrentPage(currentPage + 1)
            }

          >

            Next ▶

          </button>

        </div>

      )}

    </section>

  );

}

export default DestinationGrid;