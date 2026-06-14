import { useEffect, useState } from "react";
import { useAuth } from "../api/auth.jsx";
import { api } from "../api/client";
import DocumentForm from "../components/DocumentForm.jsx";

const FREE_LIMIT = 10;

function statusLabel(doc) {
  if (doc.status === "Expired") return `Expired ${Math.abs(doc.daysUntilExpiry)}d ago`;
  if (doc.daysUntilExpiry === 0) return "Expires today";
  return `${doc.daysUntilExpiry}d left`;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null); // doc object or {} for new
  const [showForm, setShowForm] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setDocs(await api.listDocuments());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSave(payload) {
    if (editing && editing.id) {
      await api.updateDocument(editing.id, payload);
    } else {
      await api.createDocument(payload);
    }
    setShowForm(false);
    setEditing(null);
    await load();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this document?")) return;
    await api.deleteDocument(id);
    await load();
  }

  const atLimit = !user.isPremium && docs.length >= FREE_LIMIT;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand"><span className="mark">DV</span> DocVault</div>
        <div className="meta">
          <span>{user.email}{user.isPremium ? " · Premium" : ""}</span>
          <button className="btn-ghost" onClick={logout}>Sign out</button>
        </div>
      </header>

      <div className="dash-head">
        <div>
          <h2>Your documents</h2>
          <p className="sub">Sorted by what expires next.</p>
        </div>
        <button className="btn-amber"
          disabled={atLimit}
          onClick={() => { setEditing({}); setShowForm(true); }}>
          + Add document
        </button>
      </div>

      {!user.isPremium && (
        <p className="quota">
          Free plan: <b>{docs.length}/{FREE_LIMIT}</b> documents used.
          {atLimit && " Upgrade to Premium for unlimited documents and email reminders."}
        </p>
      )}

      {loading && <p className="sub">Loading…</p>}
      {error && <div className="error">{error}</div>}

      {!loading && docs.length === 0 && (
        <div className="empty">No documents yet. Add your first one to start tracking expiry dates.</div>
      )}

      <div className="cards">
        {docs.map((d) => (
          <div key={d.id} className={`doc-card status-${d.status}`}>
            <div className="doc-main">
              <div className="doc-cat">{d.category}</div>
              <div className="doc-name">{d.name}</div>
              <div className="doc-meta">
                Expires {new Date(d.expiryDate).toLocaleDateString()}
                {d.number ? ` · ${d.number}` : ""}
              </div>
            </div>
            <span className={`badge status-${d.status}`}>{statusLabel(d)}</span>
            <div className="doc-actions">
              <button className="btn-ghost" onClick={() => { setEditing(d); setShowForm(true); }}>Edit</button>
              <button className="btn-ghost" onClick={() => handleDelete(d.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <DocumentForm
          initial={editing && editing.id ? editing : null}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
