import { useState } from "react";
import { Page, Data } from "./Shared";
import { useAction, fields, rupees } from "./actions";
import { send } from "../../services/planner";
const schemas = {
  destinations: {
    name: "Name",
    state: "State or territory",
    category: "Category",
    description: "Overview",
    price: "Estimated INR",
    duration: "Suggested days",
    bestTime: "Best season",
    thingsToDo: "Attractions (one per line)",
    coordinates: "Latitude, longitude",
    food: "Food and culture",
    stay: "Accommodation",
    transport: "Transport",
    travelTips: "Travel tips",
    image: "Image URL",
    featured: "Featured",
  },
  packages: {
    name: "Name",
    category: "Theme",
    description: "Overview",
    destinationId: "Destination",
    price: "Price per traveler (INR)",
    duration: "Days",
    included: "Included (one per line)",
    excluded: "Excluded (one per line)",
    itinerary: "Daily itinerary (one line per day)",
  },
  reviews: {
    name: "Reviewer",
    city: "City",
    text: "Review",
    sample: "Sample review",
    published: "Published",
  },
};
const arrays = ["thingsToDo", "included", "excluded", "itinerary"];
const flags = ["featured", "published", "sample"];
const numbers = ["price", "duration", "destinationId"];
function ContentForm({ section, item, data, onSave, onClose, busy }) {
  function submit(e) {
    e.preventDefault();
    const values = fields(e.currentTarget);
    for (const key of Object.keys(schemas[section])) {
      if (arrays.includes(key))
        values[key] = values[key]
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean);
      if (flags.includes(key)) values[key] = values[key] === "on";
      if (numbers.includes(key)) values[key] = Number(values[key]);
      if (key === "coordinates")
        values[key] = values[key].split(",").map(x => x.trim() ? Number(x) : NaN);
    }
    onSave(values);
  }
  return (
    <form className="admin-form" onSubmit={submit}>
      {Object.entries(schemas[section]).map(([key, label]) => (
        <label key={key}>
          {label}
          {key === "destinationId" ? (
            <select name={key} defaultValue={item[key]} required>
              {data.destinations
                .filter((d) => !d.archived)
                .map((d) => (
                  <option value={d.id} key={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          ) : flags.includes(key) ? (
            <input
              type="checkbox"
              name={key}
              defaultChecked={item[key] ?? key === "sample"}
            />
          ) : arrays.includes(key) || ["description", "text"].includes(key) ? (
            <textarea
              required
              name={key}
              defaultValue={
                arrays.includes(key) ? item[key]?.join("\n") : item[key]
              }
            />
          ) : (
            <input
              required={!["image", "city"].includes(key)}
              name={key}
              type={numbers.includes(key) ? "number" : "text"}
              min={numbers.includes(key) ? 1 : undefined}
              defaultValue={
                key === "coordinates" ? item[key]?.join(", ") : item[key]
              }
            />
          )}
        </label>
      ))}
      <div className="actions">
        <button disabled={busy}>
          Save {section === "reviews" ? "review" : "details"}
        </button>
        <button type="button" onClick={onClose}>
          Close editor
        </button>
      </div>
    </form>
  );
}
function Console({ data, stats, reload }) {
  const [section, setSection] = useState("destinations"),
    [edit, setEdit] = useState(null),
    [q, setQ] = useState("");
  const action = useAction();
  function deleteDestination(row) {
    if (!window.confirm(`Permanently delete ${row.name} from the destination catalog?`)) return;
    action.run(async () => {
      await send("/api/admin/destinations/" + row.id, "DELETE");
      setEdit(null);
      window.dispatchEvent(new Event("travelindia-catalog"));
      reload();
    }, "Destination deleted.");
  }
  const save = (row, change) =>
    action.run(async () => {
      const id = row?.id ?? row?.reference ?? row?.createdAt;
      await send(
        "/api/admin/" +
          section +
          (id != null ? "/" + encodeURIComponent(id) : ""),
        id != null ? "PATCH" : "POST",
        change,
      );
      setEdit(null);
      window.dispatchEvent(new Event("travelindia-catalog"));
      reload();
    });
  const entries = data[section].filter((r) =>
    JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="panel-tabs">
        {Object.keys(stats).map((k) => (
          <button
            key={k}
            aria-pressed={k === section}
            onClick={() => {
              setSection(k);
              setEdit(null);
              setQ("");
            }}
          >
            {k} ({stats[k]})
          </button>
        ))}
      </div>
      <h2>{section.charAt(0).toUpperCase() + section.slice(1)}</h2>
      <div className="actions">
        <label>
          Search records
          <input value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {schemas[section] && (
          <button onClick={() => setEdit({})}>Add record</button>
        )}
      </div>
      {action.feedback}
      {edit && (
        <ContentForm
          key={section + edit.id}
          section={section}
          item={edit}
          data={data}
          busy={action.busy}
          onSave={(v) => save(edit, v)}
          onClose={() => setEdit(null)}
        />
      )}
      {!entries.length && <p>No matching records.</p>}
      {entries.map((r) => (
        <article className="record" key={r.id ?? r.reference ?? r.createdAt}>
          <h3>{r.name || r.title || r.topic || r.destination || r.email}</h3>
          <p>
            {r.email} {r.status} {r.archived ? "Archived" : ""}{" "}
            {r.disabled ? "Suspended" : ""} {r.featured ? "Featured" : ""}{" "}
            {r.resolved ? "Resolved" : ""}
          </p>
          {section === "messages" && (
            <p>
              {r.topic} · {r.message}
            </p>
          )}
          {section === "reviews" && (
            <p>
              {r.text} · {r.published ? "Published" : "Hidden"}
            </p>
          )}
          {section === "bookings" && (
            <p>
              {r.reference} · {r.travellers} traveler(s) · {rupees(r.total)}
            </p>
          )}
          {schemas[section] ? (
            <>
              <button
                onClick={() => {
                  setEdit(r);
                  window.scrollTo(0, 0);
                }}
              >
                Edit {r.name}
              </button>
              <button
                disabled={action.busy}
                onClick={() => save(r, { archived: !r.archived })}
              >
                {r.archived ? "Restore" : "Archive"}
              </button>
              {section === "destinations" && (
                <button disabled={action.busy} onClick={() => deleteDestination(r)}>
                  Delete destination
                </button>
              )}
            </>
          ) : section === "users" && r.role !== "admin" ? (
            <button
              disabled={action.busy}
              onClick={() => save(r, { disabled: !r.disabled })}
            >
              {r.disabled ? "Enable traveler" : "Suspend traveler"}
            </button>
          ) : section === "messages" ? (
            <button onClick={() => save(r, { resolved: !r.resolved })}>
              {r.resolved ? "Reopen" : "Resolve"}
            </button>
          ) : section === "bookings" && r.status !== "cancelled" ? (
            <button
              onClick={() =>
                window.confirm("Cancel this demo record?") &&
                save(r, { status: "cancelled" })
              }
            >
              Cancel demo booking
            </button>
          ) : section === "subscribers" ? (
            <button
              onClick={() =>
                window.confirm("Remove this subscriber?") &&
                save(r, { remove: true })
              }
            >
              Unsubscribe
            </button>
          ) : null}
        </article>
      ))}
    </>
  );
}
export default function Admin() {
  return (
    <Page
      title="Administration"
      intro="Manage the travel collection and incoming requests."
    >
      <Data url="/api/admin" privatePage>
        {({ data, stats }, reload) => (
          <Console data={data} stats={stats} reload={reload} />
        )}
      </Data>
    </Page>
  );
}
