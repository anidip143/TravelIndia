const openGoogleMaps = (place) => {

    if (!place) {
        alert("Location not available.");
        return;
    }

    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

    window.open(url, "_blank", "noopener,noreferrer");
};

export default openGoogleMaps;