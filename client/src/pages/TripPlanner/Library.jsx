import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {usePlaces} from "../../services/usePlaces";
import { send, signInLink, useResource, useToken } from "../../services/planner";

export function LoadState({ resource }) {
  return resource.error ? <p role="alert">{resource.error} <button onClick={resource.reload}>Retry</button></p> : <p role="status">Loading…</p>;
}

export function Favorite({ id }) {
  const token = useToken();
  const library = useResource(token && "/api/planner", token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!token) return <Link to={signInLink()}>Sign in to save destination</Link>;
  if (!library.data) return <LoadState resource={library} />;
  const saved = library.data.favorites.includes(id);
  async function toggle() {
    setBusy(true); setError("");
    try {
      await send("/api/planner/favorites/" + id, "PUT", { saved: !saved });
      library.reload();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <><button disabled={busy} aria-pressed={saved} onClick={toggle}>{saved ? "Remove from saved" : "Save destination"}</button>{error && <span role="alert">{error}</span>}</>;
}

export default function Library() {
  const destinations=usePlaces();
  const token = useToken();
  const library = useResource(token && "/api/planner", token);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const place = destinations.find(p => p.name === params.get("destination")) || destinations[0];
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft] = useState(() => { try { return JSON.parse(localStorage.getItem("travelindia-saved-trip")); } catch { return null; } });
  async function create(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const destinationId = Number(fields.get("destination"));
    const draftDays = fields.get("import") ? draft.days : null;
    const days = draftDays ? draftDays.map(d => ({ destinationId, activities: d.activities || [] })) : Array.from({ length: Number(fields.get("days")) }, () => ({ destinationId, activities: [] }));
    setBusy(true); setError("");
    try {
      const { trip } = await send("/api/planner/trips", "POST", { title: fields.get("title"), departure: fields.get("departure") || (draftDays && draft.departure) || "", days, notes:draftDays?[draft.hotel?.name,draft.hotel?.address,...(draft.restaurants||[]).map(r=>r.name+" · "+r.address),...(draft.tips||[])].filter(Boolean):[], expenses: [], budgetPaise: draftDays ? draft.budgetPaise ?? Math.round((Number(String(draft.budget).replace(/[^0-9.]/g, "")) || 0) * 100) : 0 });
      navigate("/trip-planner/" + trip.id);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <section className="travel-work" id="my-trips"><h2>My trips</h2>
    {!token ? <p><Link to={signInLink()}>Sign in or create an account</Link> to save destinations and build a private itinerary.</p>
    : !library.data ? <LoadState resource={library} /> : <>
      {library.data.trips.length ? <ul>{library.data.trips.map(t => <li key={t.id}><Link to={"/trip-planner/" + t.id}>{t.title}</Link></li>)}</ul> : <p>Your first itinerary starts here.</p>}
      <h3>Saved destinations</h3>
      {library.data.favorites.length ? <ul>{library.data.favorites.map(id => <li key={id}>{destinations.some(p => p.id === id) ? <Link to={"/destination/" + id}>{destinations.find(p => p.id === id).name}</Link> : <Link to="/wishlist">Archived destination · manage wishlist</Link>}</li>)}</ul> : <p>Save places from their destination guides. <Link to="/explore">Explore India</Link></p>}
      <h3>Create a trip</h3>
      <form onSubmit={create}><label>Trip name<input name="title" required maxLength={100} placeholder="My Rajasthan trip" /></label>
      <label>Starting destination<select aria-label="Starting destination" name="destination" defaultValue={place?.id}>{destinations.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Departure (optional)<input type="date" name="departure" defaultValue={params.get("date") || ""} /></label>
      <label>Number of days<input type="number" name="days" min="1" max="21" defaultValue="3" required /></label>
      <button disabled={busy}>{busy ? "Creating…" : "Create trip"}</button></form>{draft?.days?.length > 0 && <form onSubmit={create}><input type="hidden" name="title" value={draft.destination + " itinerary"} /><input type="hidden" name="import" value="yes" /><label>Map destination for the saved {draft.destination} draft<select name="destination" defaultValue={destinations.find(p => p.name.toLowerCase() === draft.destination?.toLowerCase())?.id || ""} required><option value="" disabled>Choose a place</option>{destinations.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button disabled={busy}>Import saved activities and budget</button></form>}{error && <p role="alert">{error}</p>}
    </>}</section>;
}
