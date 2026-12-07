import { estimateBooking } from "../../services/quote";
import { useState } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import { Data, Page } from "./Shared";
import { fields, rupees, useAction } from "./actions";
import { send } from "../../services/planner";
import { usePlaces } from "../../services/usePlaces";

export function Packages() {
  const { id } = useParams();
  return (
    <Page
      title={id ? "Package guide" : "Travel packages"}
      intro="Sample journeys with estimated prices per traveler."
    >
      <Data url="/api/content">
        {(data) => <PackageList items={data.packages} id={id} />}
      </Data>
    </Page>
  );
}
function PackageList({ items, id }) {
  const places = usePlaces();
  const [q, setQ] = useState(""),
    [limit, setLimit] = useState(""),
    [category, setCategory] = useState(""),
    [place, setPlace] = useState(""),
    [sort, setSort] = useState("name");
  const get = (p) => places.find((x) => x.id === p.destinationId);
  if (id) {
    const p = items.find((x) => x.id === Number(id));
    if (!p)
      return (
        <p>
          Package unavailable. <Link to="/packages">Browse packages</Link>
        </p>
      );
    return (
      <>
        <img className="hero-photo" src={get(p)?.image} alt={get(p)?.name} />
        <h2>{p.name}</h2>
        <p>{p.description}</p>
        <p>
          {p.category} · {p.duration} days · {rupees(p.price)} per person
        </p>
        <h3>Included</h3>
        <ul>
          {p.included.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <h3>Excluded</h3>
        <ul>
          {p.excluded.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <h3>Day by day</h3>
        <ol>
          {p.itinerary.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ol>
        <Link to={"/booking?package=" + p.id}>
          Start a demo booking inquiry
        </Link>
      </>
    );
  }
  const results = items
    .filter(
      (x) =>
        (x.name + " " + get(x)?.name).toLowerCase().includes(q.toLowerCase()) &&
        (!category || category === x.category) &&
        (!place || Number(place) === x.destinationId) &&
        (!limit || x.price <= Number(limit)),
    )
    .sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : sort === "duration"
          ? a.duration - b.duration
          : a.name.localeCompare(b.name),
    );
  return (
    <>
      <form onSubmit={(e) => e.preventDefault()}>
        <label>
          Search packages
          <input value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label>
          Maximum INR
          <input
            type="number"
            min="0"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
          />
        </label>
        <label>
          Theme
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All themes</option>
            {[...new Set(items.map((p) => p.category))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Destination
          <select value={place} onChange={(e) => setPlace(e.target.value)}>
            <option value="">All destinations</option>
            {places
              .filter((d) => items.some((p) => p.destinationId === d.id))
              .map((d) => (
                <option value={d.id} key={d.id}>
                  {d.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="name">Name</option>
            <option value="price">Lowest price</option>
            <option value="duration">Shortest trip</option>
          </select>
        </label>
      </form>
      <div className="portal-grid">
        {results.map((p) => (
          <article className="portal-card" key={p.id}>
            <img loading="lazy" src={get(p)?.image} alt={get(p)?.name} />
            <small>
              {p.category} · {p.duration} days
            </small>
            <h2>
              <Link to={"/packages/" + p.id}>{p.name}</Link>
            </h2>
            <strong>{rupees(p.price)}</strong> per traveler
          </article>
        ))}
      </div>
      {!results.length && <p>No packages match these filters.</p>}
    </>
  );
}
export function Booking() {
  const { ref } = useParams();
  return (
    <Page
      title={ref ? "Demo booking confirmation" : "Plan a demo booking"}
      intro="This simulation records your travel choices. No payment or supplier reservation is made."
    >
      <Data key={ref || "new"} url="/api/account" privatePage>
        {(account) =>
          ref ? (
            <Confirmation
              booking={account.bookings.find((b) => b.reference === ref)}
            />
          ) : (
            <Data url="/api/content">
              {(content) => (
                <BookingForm account={account} packages={content.packages} />
              )}
            </Data>
          )
        }
      </Data>
    </Page>
  );
}
function Confirmation({ booking: b }) {
  if (!b)
    return (
      <p>
        Booking unavailable. <Link to="/dashboard">Open dashboard</Link>
      </p>
    );
  return (
    <>
      <h2>{b.title}</h2>
      <dl>
        {Object.entries({
          Reference: b.reference,
          Status: b.status,
          Dates: b.start + " – " + b.end,
          Travelers: b.travellers,
          "Lead traveler": b.lead,
          Estimate: rupees(b.total),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="actions no-print">
        <button onClick={() => window.print()}>
          Print or save confirmation PDF
        </button>
        <Link to="/dashboard">Booking history</Link>
      </div>
    </>
  );
}
function calendarOffset(start, offset) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return "";
  const date = new Date(start);
  if (!Number.isFinite(date.getTime()) || !date.toISOString().startsWith(start)) return "";
  date.setUTCDate(date.getUTCDate() + offset);
  return date.getUTCFullYear() > 9999 ? "" : date.toISOString().slice(0, 10);
}

function BookingForm({ account, packages }) {
  const [params] = useSearchParams(),
    navigate = useNavigate(),
    places = usePlaces(),
    action = useAction();
  const [selection, select] = useState(
      params.has("package")
        ? "p" + params.get("package")
        : "d" + (params.get("destination") || places[0]?.id),
    ),
    [start, setStart] = useState(calendarOffset(params.get("date"), 0)),
    [end, setEnd] = useState(""),
    [count, setCount] = useState(1),
    [lead, setLead] = useState(account.user.name),
    [email, setEmail] = useState(account.user.email),
    [review, setReview] = useState(null),
    [key] = useState(() => crypto.randomUUID());
  const pkg =
    selection[0] === "p"
      ? packages.find((p) => p.id === Number(selection.slice(1)))
      : null;
  const place = places.find(d => d.id === (selection.startsWith("p") ? pkg?.destinationId : Number(selection.slice(1))));
  const finish =
    pkg
      ? calendarOffset(start, pkg.duration - 1)
      : end;
  const days = 1 + (Date.parse(finish) - Date.parse(start)) / 86400000;
  const total = estimateBooking(
    pkg?.price || place?.basePrice || 0,
    place?.duration || 3,
    days,
    count,
    !!pkg,
  );
  if (review)
    return (
      <>
        <h2>Review {pkg?.name || place?.name}</h2>
        <p>
          {start} – {finish} · {count} traveler(s) · {review.lead} ·{" "}
          {review.email}
        </p>
        <p>
          Estimated total <strong>{rupees(total)}</strong>
        </p>
        <div className="actions">
          <button disabled={action.busy} onClick={() => setReview(null)}>
            Back to details
          </button>
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                const { booking } = await send("/api/reservations", "POST", {
                  ...review,
                  packageId: pkg?.id,
                  destinationId: place.id,
                  start,
                  end: finish,
                  travellers: count,
                  requestId: key,
                });
                navigate("/booking/" + booking.reference);
              })
            }
          >
            Confirm demo booking
          </button>
        </div>
        {action.feedback}
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setReview(fields(e.currentTarget));
      }}
    >
      <label>
        Journey
        <select value={selection} onChange={(e) => select(e.target.value)}>
          {!place && <option value={selection}>Choose an available journey</option>}
          {places.map((d) => (
            <option key={d.id} value={"d" + d.id}>
              {d.name}
            </option>
          ))}
          {packages.map((p) => (
            <option key={p.id} value={"p" + p.id}>
              {p.name} package
            </option>
          ))}
        </select>
      </label>
      <label>
        Arrival
        <input
          type="date"
          required
          min={new Date().toISOString().slice(0, 10)}
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        Last day
        <input
          type="date"
          required
          readOnly={!!pkg}
          min={start}
          max={
            calendarOffset(start, 59) || undefined
          }
          value={finish}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      <label>
        Travelers
        <input
          type="number"
          min="1"
          max="12"
          required
          value={count}
          onChange={(e) => setCount(Number(e.target.value))}
        />
      </label>
      <label>
        Lead traveler
        <input
          name="lead"
          maxLength={80}
          required
          value={lead}
          onChange={e => setLead(e.target.value)}
        />
      </label>
      <label>
        Contact email
        <input
          type="email"
          required
          name="email"
          maxLength={254}
          value={email}
          onChange={e => setEmail(e.target.value)}
        />
      </label>
      <button disabled={!place || (pkg && !finish)}>Review booking</button>
    </form>
  );
}
export function Journal() {
  const places = usePlaces();
  const { id } = useParams();
  return (
    <Page title="Travel journal">
      <Data url="/api/content">
        {({ blogs }) => {
          const post = blogs.find((p) => p.id === Number(id));
          return id ? (
            post ? (
              <article>
                <h2>{post.title}</h2>
                {post.body.split("\n\n").map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {places.some(d => d.id === post.destinationId) ? <Link to={"/destination/" + post.destinationId}>Open destination guide</Link> : <Link to="/explore">Explore current destination guides</Link>}
              </article>
            ) : (
              <p>
                Story unavailable. <Link to="/blog">All stories</Link>
              </p>
            )
          ) : (
            blogs.map((b) => (
              <article key={b.id}>
                <h2>
                  <Link to={"/blog/" + b.id}>{b.title}</Link>
                </h2>
                <p>{b.summary}</p>
              </article>
            ))
          );
        }}
      </Data>
    </Page>
  );
}
