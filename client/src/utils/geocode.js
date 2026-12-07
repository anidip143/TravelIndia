const cache = new Map();

const geocodeLocation = async (place) => {
  if (!place) return null;

  // Return cached result if available
  if (cache.has(place)) {
    return cache.get(place);
  }

  const searches = [
    place,
    place.replace(/,/g, " "),
    place.split(",").slice(0, 2).join(","),
    place.split(",")[0],
  ];

  for (const query of searches) {
    try {
      console.log("Searching:", query);

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
        {
          headers: {
            Accept: "application/json",
          },
        }
      );

      const data = await response.json();

      if (data.length > 0) {
        const result = {
          latitude: Number(data[0].lat),
          longitude: Number(data[0].lon),
        };

        // Save to cache
        cache.set(place, result);

        return result;
      }
    } catch (error) {
      console.error(error);
    }
  }

  return null;
};

export default geocodeLocation;