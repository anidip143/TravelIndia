import { useEffect, useState } from "react";
import defaults, { presentDestination } from "../data/destinations";
import { request } from "./api";
import { Catalog } from "./usePlaces";
export function CatalogProvider({ children }) {
  const [places, setPlaces] = useState(defaults);
  useEffect(() => {
    let active = true;
    function refresh() {
      request("/api/destinations")
        .then((data) => {
          if (active) setPlaces(data.destinations.map(presentDestination));
        })
        .catch(() => {});
    }
    refresh();
    window.addEventListener("travelindia-catalog", refresh);
    return () => {
      active = false;
      window.removeEventListener("travelindia-catalog", refresh);
    };
  }, []);
  return <Catalog.Provider value={places}>{children}</Catalog.Provider>;
}
