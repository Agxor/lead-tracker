import { useEffect, useMemo, useState } from "react";
import { getLeads, createLead, updateLead, deleteLead } from "./api.js";

const STATUSES = ["New", "Contacted", "Closed"];
const TYPES = [
  { value: "client", label: "Client" },
  { value: "sponsor", label: "Sponsor" },
  { value: "partner", label: "Community partner" },
];
const typeLabel = (v) => TYPES.find((t) => t.value === v)?.label ?? v;
const emptyForm = { name: "", type: "client", status: "New", contact: "", notes: "" };
const AVATAR_COLORS = ["#4c5bd4", "#0e8f7e", "#c2570c", "#9333ea", "#be185d", "#0369a1"];

function Avatar({ name }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
  const color = AVATAR_COLORS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATAR_COLORS.length];
  return <span className="avatar" style={{ background: color }} aria-hidden="true">{initials}</span>;
}

function ContactLink({ value }) {
  if (!value) return <span className="muted">No contact info</span>;
  if (value.includes("@")) return <a href={`mailto:${value}`}>{value}</a>;
  if (/^[+\d][\d\s()\-.]{5,}$/.test(value)) return <a href={`tel:${value.replace(/[^\d+]/g, "")}`}>{value}</a>;
  return value;
}

export default function App() {
  const [leads, setLeads] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(new Set()); // ids of ticked rows

  async function load() {
    try {
      setLeads(await getLeads());
      setError("");
    } catch {
      setError("Could not load leads. Is the server running on port 4000?");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  // Close the panel with the Escape key
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const matching = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) =>
      (!typeFilter || l.type === typeFilter) &&
      (!q || [l.name, l.contact, l.notes].some((f) => (f || "").toLowerCase().includes(q)))
    );
  }, [leads, search, typeFilter]);

  const visible = statusFilter ? matching.filter((l) => l.status === statusFilter) : matching;
  const countFor = (s) => (s ? matching.filter((l) => l.status === s).length : matching.length);
  const totals = Object.fromEntries(STATUSES.map((s) => [s, leads.filter((l) => l.status === s).length]));

  // Only rows currently shown count as selected (hidden ones are ignored)
  const selectedVisible = visible.filter((l) => selected.has(l.id));
  const allSelected = visible.length > 0 && selectedVisible.length === visible.length;

  function toggleOne(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }
  function toggleAll() {
    setSelected(allSelected ? new Set() : new Set(visible.map((l) => l.id)));
  }

  async function bulkDelete() {
    const ids = selectedVisible.map((l) => l.id);
    const n = ids.length;
    if (!window.confirm(`Delete ${n} lead${n === 1 ? "" : "s"}? This can't be undone.`)) return;
    const results = await Promise.allSettled(ids.map((id) => deleteLead(id)));
    const failed = results.filter((r) => r.status === "rejected").length;
    setSelected(new Set());
    await load();
    if (failed) setError(`${failed} lead${failed === 1 ? "" : "s"} could not be deleted.`);
  }

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function openNew() { setEditingId(null); setForm(emptyForm); setError(""); setDrawerOpen(true); }
  function startEdit(l) {
    setEditingId(l.id);
    setForm({ name: l.name, type: l.type, status: l.status, contact: l.contact, notes: l.notes });
    setError("");
    setDrawerOpen(true);
  }
  function closeDrawer() { setDrawerOpen(false); setEditingId(null); setForm(emptyForm); setError(""); }

  async function submit(e) {
    e.preventDefault();
    try {
      if (editingId) await updateLead(editingId, form);
      else await createLead(form);
      closeDrawer();
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function changeStatus(lead, status) {
    setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status } : l)));
    try {
      await updateLead(lead.id, { ...lead, status });
    } catch (err) {
      setError(err.message);
      await load();
    }
  }

  async function remove(lead) {
    if (!window.confirm(`Delete "${lead.name}"? This can't be undone.`)) return;
    try {
      await deleteLead(lead.id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  const filtering = statusFilter || typeFilter || search.trim();

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <div className="hero-top">
            <div>
              <h1>Lead tracker</h1>
              <p>Every client, sponsor, and community partner you are working with, in one place.</p>
            </div>
            <button className="btn accent" onClick={openNew}>Add lead</button>
          </div>

          <div className="pipeline">
            <div className="bar" role="img" aria-label={`Pipeline: ${totals.New} new, ${totals.Contacted} contacted, ${totals.Closed} closed`}>
              {STATUSES.map((s) => totals[s] > 0 && (
                <span key={s} className={`seg ${s.toLowerCase()}`} style={{ flexGrow: totals[s] }} />
              ))}
              {leads.length === 0 && <span className="seg empty-seg" />}
            </div>
            <ul className="legend">
              {STATUSES.map((s) => (
                <li key={s}><span className={`dot ${s.toLowerCase()}`} /><strong>{totals[s]}</strong> {s}</li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <main className="wrap main">
        {error && !drawerOpen && <p className="banner" role="alert">{error}</p>}

        <div className="card">
          <div className="filters">
            <input type="search" className="search" placeholder="Search by name, contact, or notes"
              value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search leads" />
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} aria-label="Filter by type" style={{ cursor: "pointer" }}>
              <option value="">All types</option>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <div className="tabs" role="group" aria-label="Filter by status">
              {["", ...STATUSES].map((s) => (
                <button key={s || "all"} className={statusFilter === s ? "tab active" : "tab"}
                  aria-pressed={statusFilter === s} onClick={() => setStatusFilter(s)}>
                  {s || "All"} <span className="tab-count">{countFor(s)}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedVisible.length > 0 && (
            <div className="bulkbar" role="status">
              <span><strong>{selectedVisible.length}</strong> selected</span>
              <div>
                <button className="btn ghost" onClick={() => setSelected(new Set())}>Clear</button>
                <button className="btn danger-solid" onClick={bulkDelete}>Delete selected</button>
              </div>
            </div>
          )}

          {loading ? <p className="empty">Loading leads…</p> : visible.length === 0 ? (
            <div className="empty">
              <p>{filtering ? "No leads match these filters." : "No leads yet."}</p>
              {!filtering && <button className="btn accent" onClick={openNew}>Add your first lead</button>}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="check">
                      <input type="checkbox" checked={allSelected} aria-label="Select all leads"
                        ref={(el) => { if (el) el.indeterminate = selectedVisible.length > 0 && !allSelected; }}
                        onChange={toggleAll} />
                    </th>
                    <th>Lead</th><th>Type</th><th>Status</th><th>Contact</th><th>Notes</th><th><span className="sr">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((l) => (
                    <tr key={l.id} className={selected.has(l.id) ? "selected" : ""}>
                      <td className="check">
                        <input type="checkbox" checked={selected.has(l.id)} onChange={() => toggleOne(l.id)}
                          aria-label={`Select ${l.name}`} />
                      </td>
                      <td><div className="lead"><Avatar name={l.name} /><span className="lead-name">{l.name}</span></div></td>
                      <td className="type">{typeLabel(l.type)}</td>
                      <td>
                        <select className={`status-select ${l.status.toLowerCase()}`} value={l.status}
                          onChange={(e) => changeStatus(l, e.target.value)} aria-label={`Status for ${l.name}`}>
                          {STATUSES.map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td><ContactLink value={l.contact} /></td>
                      <td className="notes">{l.notes || <span className="muted">None</span>}</td>
                      <td className="row-actions">
                        <button className="btn ghost" onClick={() => startEdit(l)}>Edit</button>
                        <button className="btn ghost danger" onClick={() => remove(l)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {drawerOpen && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && closeDrawer()}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={editingId ? "Edit lead" : "Add a lead"}>
            <form onSubmit={submit}>
              <div className="drawer-head">
                <h2>{editingId ? "Edit lead" : "Add a lead"}</h2>
                <button type="button" className="btn ghost" onClick={closeDrawer}>Close</button>
              </div>
              <div className="fields">
                <label>Name
                  <input name="name" value={form.name} onChange={change} placeholder="Person or organization" required autoFocus />
                </label>
                <div className="two">
                  <label>Type
                    <select name="type" value={form.type} onChange={change}>
                      {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </select>
                  </label>
                  <label>Status
                    <select name="status" value={form.status} onChange={change}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                </div>
                <label>Contact
                  <input name="contact" value={form.contact} onChange={change} placeholder="Email or phone" />
                </label>
                <label>Notes
                  <textarea name="notes" value={form.notes} onChange={change} rows={4} placeholder="Anything worth remembering" />
                </label>
                {error && <p className="error" role="alert">{error}</p>}
              </div>
              <div className="drawer-foot">
                <button type="button" className="btn" onClick={closeDrawer}>Cancel</button>
                <button type="submit" className="btn accent">{editingId ? "Save changes" : "Add lead"}</button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}