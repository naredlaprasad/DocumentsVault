import { useState } from "react";

const CATEGORIES = ["Passport", "Visa", "License", "Insurance", "Warranty", "Other"];

function toDateInput(value) {
  if (!value) return "";
  return new Date(value).toISOString().slice(0, 10);
}

export default function DocumentForm({ initial, onSave, onClose }) {
  const [name, setName] = useState(initial?.name || "");
  const [category, setCategory] = useState(initial?.category || "Passport");
  const [number, setNumber] = useState(initial?.number || "");
  const [expiryDate, setExpiryDate] = useState(toDateInput(initial?.expiryDate));
  const [notes, setNotes] = useState(initial?.notes || "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) { setError("Please give the document a name."); return; }
    if (!expiryDate) { setError("Please set an expiry date."); return; }
    setBusy(true);
    setError("");
    try {
      await onSave({
        name,
        category,
        number: number || null,
        expiryDate: new Date(expiryDate).toISOString(),
        notes: notes || null,
      });
    } catch (err) {
      setError(err.message || "Could not save.");
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3>{initial ? "Edit document" : "Add a document"}</h3>
        <form onSubmit={submit}>
          <label htmlFor="name">Name</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="e.g. My passport" />

          <div className="row2">
            <div>
              <label htmlFor="category">Category</label>
              <select id="category" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="expiry">Expiry date</label>
              <input id="expiry" type="date" value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)} />
            </div>
          </div>

          <label htmlFor="number">Reference number (optional)</label>
          <input id="number" value={number} onChange={(e) => setNumber(e.target.value)} />

          <label htmlFor="notes">Notes (optional)</label>
          <textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />

          {error && <div className="error">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-amber" disabled={busy}>
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
