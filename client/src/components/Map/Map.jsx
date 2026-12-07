import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
} from "react-leaflet";

import L from "leaflet";

import "./Map.css";

import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Destination Icon
const destinationIcon = new L.Icon({
  iconUrl:
    markerIcon,
  className: "marker-destination",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Hotel Icon
const hotelIcon = new L.Icon({
  iconUrl:
    markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Restaurant Icon
const restaurantIcon = new L.Icon({
  iconUrl:
    markerIcon,
  className: "marker-restaurant",
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function Map({
  stops,

  latitude,

  longitude,

  destination,

  hotel,

  hotelLatitude,

  hotelLongitude,

  restaurantLocations,

}) {

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {

    return (
      <div className="map-error">

        📍 Map Location Not Available

      </div>
    );

  }

  return (

    <div className="map-section">

      <h2>

        🗺️ Interactive Trip Map

      </h2>

      <MapContainer

        center={stops?.length > 1 ? undefined : [latitude, longitude]}

        zoom={stops?.length > 1 ? undefined : stops ? 9 : 13}
        bounds={stops?.length > 1 ? stops.map(p => p.coordinates) : undefined}
        boundsOptions={{ padding: [24, 24] }}

        scrollWheelZoom={true}

        className="leaflet-map"

      >

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {stops?.map(p => <Marker key={p.id} position={p.coordinates} title={p.name}><Popup>{p.name}</Popup></Marker>)}
        {/* Destination */}

        {!stops && <Marker

          position={[latitude, longitude]}

          icon={destinationIcon}

        >

          <Popup>

            <strong>📍 Destination</strong>

            <br />

            {destination}

          </Popup>

        </Marker>}

        {/* Hotel */}

        {Number.isFinite(hotelLatitude) && Number.isFinite(hotelLongitude) && (

          <Marker

            position={[hotelLatitude, hotelLongitude]}

            icon={hotelIcon}

          >

            <Popup>

              <strong>🏨 Hotel</strong>

              <br />

              {hotel}

            </Popup>

          </Marker>

        )}

        {/* Restaurants */}

        {restaurantLocations?.map((restaurant, index) => (

          <Marker

            key={index}

            position={[
              restaurant.latitude,
              restaurant.longitude,
            ]}

            icon={restaurantIcon}

          >

            <Popup>

              <strong>🍽️ Restaurant</strong>

              <br />

              {restaurant.name}

            </Popup>

          </Marker>

        ))}

      </MapContainer>

    </div>

  );
}

export default Map;