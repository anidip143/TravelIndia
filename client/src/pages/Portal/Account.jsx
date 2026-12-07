import { Link, useLocation } from "react-router-dom";
import { Page, Data } from "./Shared";
import { fields, rupees, useAction } from "./actions";
import { send } from "../../services/planner";
import { getAuthSession, storeAuthSession } from "../../services/auth";
import { usePlaces } from "../../services/usePlaces";
export function Dashboard() {
  const wishlist = useLocation().pathname === "/wishlist";
  return (
    <Page title={wishlist ? "My wishlist" : "My travel dashboard"}>
      <Data privatePage url="/api/account">
        {(data, reload) => (
          <AccountView data={data} reload={reload} wishlist={wishlist} />
        )}
      </Data>
    </Page>
  );
}
function AccountView({ data, reload, wishlist }) {
  const action = useAction(),
    places = usePlaces(),
    { user, trips, favorites, bookings } = data;
  const update = (fn) =>
    action.run(async () => {
      await fn();
      reload();
    });
  const saved = (
    <>
      <h2>Saved destinations</h2>
      {!favorites.length && (
        <p>
          Your wishlist is empty.{" "}
          <Link to="/explore">Discover destinations</Link>
        </p>
      )}
      <div className="portal-grid">
        {favorites.map((id) => (
          <article className="portal-card" key={id}>
            {places.some((p) => p.id === id) ? (
              <Link to={"/destination/" + id}>
                {places.find((p) => p.id === id).name}
              </Link>
            ) : (
              "Archived destination"
            )}{" "}
            <button
              disabled={action.busy}
              onClick={() =>
                update(() =>
                  send("/api/planner/favorites/" + id, "PUT", { saved: false }),
                )
              }
            >
              Remove
            </button>
          </article>
        ))}
      </div>
    </>
  );
  if (wishlist)
    return (
      <>
        {saved}
        {action.feedback}
      </>
    );
  const upcoming = bookings.filter(
    (b) =>
      b.status === "demo confirmed" &&
      b.start >= new Date().toISOString().slice(0, 10),
  );
  return (
    <>
      <h2>{user.name}</h2>
      <p>{user.email}</p>
      <div className="actions">
        <Link to="/trip-planner">Create an itinerary</Link>
        <Link to="/wishlist">Wishlist</Link>
        {user.role === "admin" && <Link to="/admin">Open administration</Link>}
      </div>
      <h2>Upcoming demo trips</h2>
      <p>
        {upcoming.length
          ? upcoming.map((b) => b.title + " · " + b.start).join(" / ")
          : "No upcoming demo bookings."}
      </p>
      <h2>Saved itineraries and expenses</h2>
      {trips.length ? (
        trips.map((t) => (
          <article key={t.id}>
            <Link to={"/trip-planner/" + t.id}>{t.title}</Link>
            <p>
              {rupees(t.spent / 100)} spent · {rupees(t.budget / 100)} budget
            </p>
          </article>
        ))
      ) : (
        <p>No itineraries saved yet.</p>
      )}
      <h2>Booking history</h2>
      {bookings.length ? (
        bookings.map((b) => (
          <article key={b.reference}>
            <Link to={"/booking/" + b.reference}>{b.title}</Link>
            <p>
              {b.start} · {b.status} · {rupees(b.total)}
            </p>
            {b.status === "demo confirmed" &&
              b.start > new Date().toISOString().slice(0, 10) && (
                <button
                  disabled={action.busy}
                  onClick={() =>
                    window.confirm("Cancel this demo booking?") &&
                    update(() =>
                      send("/api/reservations/" + b.reference, "PATCH", {}),
                    )
                  }
                >
                  Cancel booking
                </button>
              )}
          </article>
        ))
      ) : (
        <p>
          No bookings yet. <Link to="/packages">Browse packages</Link>
        </p>
      )}
      {saved}
      <h2>Review your experience</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget,
            values = fields(form);
          action.run(async () => {
            await send("/api/reviews", "POST", values);
            form.reset();
          }, "Review submitted for moderation.");
        }}
      >
        <label>
          Your review
          <textarea name="text" maxLength={800} required />
        </label>
        <button disabled={action.busy}>Submit review</button>
      </form>
      <h2>Account settings</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const value = fields(e.currentTarget);
          update(async () => {
            const response = await send("/api/account", "PATCH", value);
            storeAuthSession({ ...getAuthSession(), user: response.user });
          });
        }}
      >
        <label>
          Display name
          <input
            name="name"
            minLength={2}
            maxLength={80}
            defaultValue={user.name}
            required
          />
        </label>
        <button disabled={action.busy}>Update profile</button>
      </form>
      <Link to="/forgot-password">Reset password</Link>
      {action.feedback}
    </>
  );
}
export function Recovery() {
  const reset = useLocation().pathname === "/reset-password",
    action = useAction();
  return (
    <Page title={reset ? "Choose a new password" : "Recover your account"}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = fields(e.currentTarget);
          action.run(
            async () => {
              await send(
                "/api/auth/" + (reset ? "reset" : "forgot"),
                "POST",
                reset
                  ? { token: location.hash.slice(1), password: values.password }
                  : values,
              );
              if (reset) history.replaceState(null, "", "/reset-password");
            },
            reset
              ? "Password updated. Sign in to continue."
              : "Check your inbox for a reset link if your account is eligible.",
          );
        }}
      >
        {reset ? (
          <label>
            New password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={256}
              required
            />
          </label>
        ) : (
          <label>
            Account email
            <input type="email" required name="email" />
          </label>
        )}
        <button disabled={action.busy}>
          {reset ? "Reset password" : "Send recovery link"}
        </button>
      </form>
      {action.feedback}
      <Link to="/auth">Return to sign in</Link>
    </Page>
  );
}
