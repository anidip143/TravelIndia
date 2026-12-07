import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import Footer from "../../components/Footer/Footer";
import TripMap from "../../components/Map/Map";
import {presentDestination} from "../../data/destinations";
import { money, send, signInLink, useResource, useToken } from "../../services/planner";
import { LoadState } from "./Library";
import "./Workspace.css";

const categories = ["Stay", "Food", "Transport", "Activities", "Other"];

function Day({ day, index, save, destinations }) {
  function add(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = form.elements.activity.value.trim();
    save({ ...day, activities: [...day.activities, value] }).then(ok => { if (ok) form.reset(); });
  }
  return <article><h3>Day {index + 1}</h3>
    <label>Destination for day {index + 1}<select aria-label={"Destination for day " + (index + 1)} value={day.destinationId} onChange={e => save({ ...day, destinationId: Number(e.target.value) })}>
      {destinations.filter(p => !p.archived || p.id === day.destinationId).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
    {!day.activities.length && <p>No activities planned yet.</p>}
    {day.activities.map((activity, i) => <form key={i + activity} onSubmit={e => {
      e.preventDefault();
      const value = e.currentTarget.elements.text.value;
      save({ ...day, activities: day.activities.map((a, j) => i === j ? value : a) });
    }}><label>Activity {i + 1}<input name="text" defaultValue={activity} required maxLength={160} /></label>
    <button>Save edit</button><button type="button" onClick={() => save({ ...day, activities: day.activities.filter((_, j) => j !== i) })}>Remove activity</button></form>)}
    <form onSubmit={add}><label>New activity<input name="activity" required maxLength={160} /></label><button>Add activity</button></form>
  </article>;
}

function Workspace({ initial, reload, destinations }) {
  const [{ trip, budget }, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function save(change) {
    setBusy(true); setError(""); setMessage("");
    try {
      setSaved(await send("/api/planner/trips/" + trip.id, "PUT", { ...trip, ...change }));
      setMessage("Changes saved."); return true;
    } catch (e) { setError(e.message); return false; } finally { setBusy(false); }
  }
  const places=new Map(destinations.map(p=>[p.id,p]));
  const stops = [...new Set(trip.days.map(d => d.destinationId))].map(id => places.get(id));
  function addExpense(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const expense = { label: fields.get("label"), category: fields.get("category"), paise: Math.round(Number(fields.get("amount")) * 100) };
    save({ expenses: [...trip.expenses, expense] }).then(ok => { if (ok) form.reset(); });
  }
  return <section className="travel-work"><Link to="/trip-planner">All my trips</Link><h1>{trip.title}</h1>
    <p>{trip.departure && <>Departing {trip.departure} · </>}{trip.days.length} days · {stops.map(p => p.name).join(" · ")}</p>
    <div className="no-print"><button disabled={busy} onClick={async()=>{try{await navigator.clipboard.writeText(trip.title+"\n"+trip.days.map((d,i)=>"Day "+(i+1)+" · "+places.get(d.destinationId).name+"\n"+d.activities.join("\n")).join("\n\n"));setMessage("Itinerary copied for sharing.");}catch{setError("Clipboard unavailable. Print your itinerary to share a PDF.");}}}>Copy itinerary</button> <button disabled={busy} onClick={async()=>{if(!window.confirm("Delete this saved trip?"))return;try{setBusy(true);await send("/api/planner/trips/"+trip.id,"DELETE",{version:trip.version});location.assign("/trip-planner");}catch(e){setError(e.message);setBusy(false);}}}>Delete trip</button> <button onClick={() => window.print()}>Print or save PDF</button>
    <span role="status">{busy ? "Saving…" : message}</span>{error && <p role="alert">{error} <button onClick={reload}>Reload saved trip</button></p>}</div>
    <fieldset className="no-print" disabled={busy}><legend>Trip details</legend>
      <form onSubmit={e => { e.preventDefault(); save({ title: e.currentTarget.elements.title.value, departure: e.currentTarget.elements.departure.value }); }}>
      <label>Trip name<input name="title" defaultValue={trip.title} required maxLength={100} /></label><label>Departure<input type="date" name="departure" defaultValue={trip.departure || ""} /></label><button>Save trip details</button></form>
      {trip.days.map((day, i) => <Day destinations={destinations} key={i} day={day} index={i} save={updated => save({ days: trip.days.map((d, j) => j === i ? updated : d) })} />)}
      {trip.days.length < 21 && destinations.some(p => !p.archived) && <button onClick={() => save({ days: [...trip.days, { destinationId: destinations.find(p => !p.archived && p.id === trip.days.at(-1).destinationId)?.id ?? destinations.find(p => !p.archived).id, activities: [] }] })}>Add day</button>}
    </fieldset>
    <div className="print-days">{trip.days.map((day, i) => <section key={i}><h3>Day {i + 1} · {places.get(day.destinationId).name}</h3><ul>{day.activities.map((a,j) => <li key={j}>{a}</li>)}</ul></section>)}</div>
    <div className="no-print"><TripMap key={stops.map(p => p.id).join("-")} stops={stops} latitude={stops[0].coordinates[0]} longitude={stops[0].coordinates[1]} /></div>
    {trip.notes?.length>0 && <><h2>Travel notes and estimates</h2><ul>{trip.notes.map((n,i)=><li key={i}>{n}</li>)}</ul></>}<h2>Trip budget</h2>
    <p>Expenses total <strong>{money(budget.total)}</strong>{trip.budgetPaise > 0 && <> · Budget {money(trip.budgetPaise)} · Remaining {money(trip.budgetPaise - budget.total)}</>}</p>
    {!trip.expenses.length && <p>No expenses recorded.</p>}
    <ul>{Object.entries(budget.byCategory).map(([category, total]) => <li key={category}>{category} · {money(total)}</li>)}</ul>
    <ul>{trip.expenses.map((e,i) => <li key={i}>{e.label} · {e.category} · {money(e.paise)} <button className="no-print" disabled={busy} onClick={() => save({ expenses: trip.expenses.filter((_, j) => j !== i) })}>Remove expense</button></li>)}</ul>
    <fieldset disabled={busy} className="no-print"><legend>Manage budget</legend>
      <form onSubmit={e => { e.preventDefault(); save({ budgetPaise: Math.round(Number(e.currentTarget.elements.limit.value) * 100) }); }}>
      <label>Budget in INR<input type="number" name="limit" min="0" max="100000000" step="0.01" defaultValue={trip.budgetPaise / 100} required /></label><button>Set budget</button></form>
      <form onSubmit={addExpense}><label>Expense description<input name="label" required maxLength={100} /></label>
      <label>Category<select aria-label="Category" name="category">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Amount in INR<input name="amount" type="number" min="0.01" max="100000000" step="0.01" required /></label><button>Add expense</button></form>
    </fieldset></section>;
}

export default function Editor() {
  const { id } = useParams();
  const token = useToken();
  const resource = useResource(token && "/api/planner/trips/" + id, token);
  const catalog=useResource(token && "/api/planner/places",token);
  return <div className="editor-page"><Navbar /><main>{!token ? <section className="travel-work"><Link to={signInLink()}>Sign in to open your trip</Link></section>
  : resource.data && catalog.data ? <Workspace destinations={catalog.data.destinations.map(presentDestination)} key={token + id} initial={resource.data} reload={resource.reload} /> : <section className="travel-work"><Link to="/trip-planner">All my trips</Link><LoadState resource={resource.data ? catalog : resource} /></section>}</main><Footer /></div>;
}
