import { Link, useLocation } from "react-router-dom";
import { Page, Data } from "./Shared";
import { useAction, fields } from "./actions";
import { send } from "../../services/planner";
import { usePlaces } from "../../services/usePlaces";
import credits from "../../data/credits.json";
export function HomeExtras() {
  const a = useAction(),
    places = usePlaces(),
    month = new Date().getMonth();
  const season =
    month < 2 || month === 11
      ? ["Goa", "Jaipur", "Puri"]
      : month < 5
        ? ["Manali", "Darjeeling", "Sikkim"]
        : month < 9
          ? ["Ladakh", "Munnar", "Ooty"]
          : ["Varanasi", "Kerala", "Kolkata"];
  return (
    <section className="home-extras">
      <div className="travel-work">
        <h2>Popular travel packages</h2>
        <Data url="/api/content">
          {({ packages }) => (
            <div className="portal-grid">
              {packages.slice(0, 3).map((p) => (
                <article className="portal-card" key={p.id}>
                  <small>
                    {p.category} · {p.duration} days
                  </small>
                  <h3>
                    <Link to={"/packages/" + p.id}>{p.name}</Link>
                  </h3>
                  <p>From ₹{p.price.toLocaleString("en-IN")} per traveler</p>
                </article>
              ))}
            </div>
          )}
        </Data>
        <Link to="/packages">All travel packages</Link>
        <h2>This season in India</h2>
        <p>
          {season
            .map((n) => places.find((p) => p.name === n))
            .filter(Boolean)
            .map((p) => (
              <span key={p.id}>
                <Link to={"/destination/" + p.id}>{p.name}</Link> ·{" "}
              </span>
            ))}{" "}
          Seasonal planning suggestions.
        </p>
        <h2>Before you travel</h2>
        <details>
          <summary>Does a demo booking reserve a room?</summary>
          <p>
            Demo bookings create a reference in your dashboard. Arrange
            transport and accommodation directly with the supplier.
          </p>
        </details>
        <details>
          <summary>Can I plan without an AI key?</summary>
          <p>
            Yes. The planner can build a day-by-day starter itinerary from the
            destination guide.
          </p>
        </details>
        <details>
          <summary>Where can I find my trips?</summary>
          <p>
            Open your <Link to="/dashboard">travel dashboard</Link> to reopen
            trips or download booking confirmations.
          </p>
        </details>
        <h2>TravelIndia newsletter</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              values = fields(form);
            a.run(async () => {
              await send("/api/newsletter", "POST", values);
              form.reset();
            }, "Subscription recorded.");
          }}
        >
          <label>
            Email address
            <input type="email" name="email" required maxLength={254} />
          </label>
          <button disabled={a.busy}>Subscribe</button>
        </form>
        {a.feedback}
        <p>
          Have a planning question?{" "}
          <Link to="/contact">Contact TravelIndia</Link>
        </p>
      </div>
    </section>
  );
}
export function Info() {
  const path = useLocation().pathname;
  if (path === "/credits")
    return (
      <Page title="Image credits">
        <p>
          Font licenses · <a href="/licenses/DM-Sans.txt">DM Sans</a> ·{" "}
          <a href="/licenses/Playfair-Display.txt">Playfair Display</a> ·{" "}
          <a href="/licenses/Poppins.txt">Poppins</a>
        </p>
        <p>
          Destination photographs from Wikimedia Commons are displayed at
          reduced sizes.
        </p>
        {Object.entries(credits).map(([name, c]) => (
          <p key={name}>
            <strong>{name}</strong> · {c.author} ·{" "}
            <a href={c.source}>Original photograph</a> ·{" "}
            <a href={c.licenseUrl || c.source}>{c.license}</a>
          </p>
        ))}
      </Page>
    );
  if (path === "/privacy")
    return (
      <Page title="Privacy">
        <h2>Information stored</h2>
        <p>
          TravelIndia stores your account email, display name, hashed password,
          saved plans, wishlist, booking details and messages. Newsletter
          registration stores your email address. Authentication uses a session
          cookie and a browser-local account indicator.
        </p>
        <p>
          If you choose Google sign-in, TravelIndia uses your verified Google identifier,
          name, email and profile picture URL to create or link your account. We record
          when you last signed in. Linking an existing password account requires its password.
        </p>
        <h2>Optional external services</h2>
        <p>
          When configured, the AI provider receives your trip brief. Maps and
          externally hosted images may send connection information to their
          providers. Avoid entering sensitive personal information in travel
          prompts.
        </p>
        <h2>Your information</h2>
        <p>
          Use the dashboard to edit your profile, manage trips and cancel
          eligible bookings. <Link to="/contact">Contact the operator</Link> for
          access or removal requests.
        </p>
      </Page>
    );
  if (path === "/terms")
    return (
      <Page title="Terms of use">
        <p>
          TravelIndia is a travel planning demonstration. Prices, sample
          reviews, suggested activities and AI output are illustrative. Confirm
          costs, opening hours, transport and entry requirements independently.
        </p>
        <p>
          A demo confirmation is a planning record. It creates no supplier
          reservation or payment obligation. Keep account credentials private
          and submit only material you have permission to use.
        </p>
        <Link to="/contact">Contact the operator</Link>
      </Page>
    );
  return (
    <Page title="Page not found">
      <p>We couldn’t find that page.</p>
      <Link to="/explore">Explore destinations</Link>
    </Page>
  );
}
