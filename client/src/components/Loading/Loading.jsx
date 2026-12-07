import "./Loading.css";

function Loading() {
  return (
    <div className="loading-container">

      <div className="ai-loader">

        <div className="loader-circle"></div>

      </div>

      <h2>🤖 AI is Planning Your Trip...</h2>

      <p>Please wait while we create the perfect itinerary.</p>

      <div className="loading-steps">

        <div className="loading-step">
          🌍 Finding Best Destination Spots...
        </div>

        <div className="loading-step">
          🏨 Searching Best Hotels...
        </div>

        <div className="loading-step">
          🍽 Finding Popular Restaurants...
        </div>

        <div className="loading-step">
          📅 Preparing Day-wise Plan...
        </div>

        <div className="loading-step">
          💰 Calculating Budget...
        </div>

        <div className="loading-step">
          ✨ Almost Done...
        </div>

      </div>

    </div>
  );
}

export default Loading;