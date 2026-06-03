import { useState } from "react";

// ── Config ────────────────────────────────────────────────────────────────────
const SUBMIT_URL = "/api/submit";

// ── Fleet-level inspection checklist ─────────────────────────────────────────
const CHECKLIST = [
  { id: "all_clean",      label: "All vehicles are clean" },
  { id: "driver_area",    label: "Nothing is blocking the driver area" },
  { id: "belongings",     label: "Customer belongings were not removed" },
  { id: "debris",         label: "All loose trash and service debris was picked up" },
  { id: "grease",         label: "Grease and residue was cleaned" },
  { id: "damage",         label: "Nothing was damaged or left loose" },
  { id: "pedals",         label: "Nothing is on the pedals" },
  { id: "dangerous",      label: "Nothing was left in a dangerous position" },
  { id: "tire_shine",     label: "No tire shine was applied" },
  { id: "shiny_products", label: "No shiny products were applied" },
  { id: "matte_finish",   label: "Vehicle finish looks matte/natural" },
  { id: "not_touched",    label: "Trucks not in service plan were not sprayed or touched" },
  { id: "same_before",    label: "Each vehicle looks the same as before, just clean" },
  { id: "walkaround",     label: "Final walkaround completed" },
];

// ── Seed data ─────────────────────────────────────────────────────────────────
const SEED_FLEET = {
  id: "f1",
  name: "Core Contracting, Inc.",
  vehicles: Array.from({ length: 10 }, (_, i) => ({
    id: `v${i + 1}`,
    label: `Truck #${i + 1}`,
  })),
};

// ── localStorage helpers ──────────────────────────────────────────────────────
const lsGet = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const lsSet = (k, v)  => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const lsStr = (k, fb = "") => { try { return localStorage.getItem(k) || fb; } catch { return fb; } };

// ── Component ─────────────────────────────────────────────────────────────────
export default function App() {
  const [view,       setView]       = useState("home");
  const [fleets,     setFleets]     = useState(() => lsGet("zs_fleets", [SEED_FLEET]));
  const [fleet,      setFleet]      = useState(null);
  const [tech,       setTech]       = useState(() => lsStr("zs_tech"));
  const [vChecks,    setVChecks]    = useState({});
  const [clChecks,   setClChecks]   = useState({});
  const [notes,      setNotes]      = useState("");
  const [addMode,    setAddMode]    = useState(false);
  const [newVLabel,  setNewVLabel]  = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitErr,  setSubmitErr]  = useState(false);
  const [showModal,  setShowModal]  = useState(false); // Quick Complete modal

  // ── Derived state ─────────────────────────────────────────────────────────────
  const vehicles     = fleet?.vehicles ?? [];
  const vDone        = vehicles.filter(v =>  vChecks[v.id]).length;
  const clDone       = CHECKLIST.filter(i => clChecks[i.id]).length;
  const allVChecked  = vehicles.length > 0 && vehicles.every(v => vChecks[v.id]);
  const allClChecked = CHECKLIST.every(i => clChecks[i.id]);
  const allPassed    = allVChecked && allClChecked && !notes.trim();

  // ── Actions ───────────────────────────────────────────────────────────────────
  const startInspection = (f) => {
    setFleet(f);
    setVChecks({});
    setClChecks({});
    setNotes("");
    setAddMode(false);
    setNewVLabel("");
    setSubmitErr(false);
    setShowModal(false);
    setView("inspect");
  };

  const checkAllVehicles  = () => setVChecks(Object.fromEntries(vehicles.map(v => [v.id, true])));
  const checkAllChecklist = () => setClChecks(Object.fromEntries(CHECKLIST.map(i => [i.id, true])));

  // Quick Complete: auto-check all vehicles then open the modal
  const handleQuickComplete = () => {
    checkAllVehicles();
    setSubmitErr(false);
    setShowModal(true);
  };

  const addVehicle = () => {
    if (!newVLabel.trim()) return;
    const v       = { id: `v_${Date.now()}`, label: newVLabel.trim() };
    const updated = fleets.map(f =>
      f.id === fleet.id ? { ...f, vehicles: [...f.vehicles, v] } : f
    );
    setFleets(updated);
    lsSet("zs_fleets", updated);
    setFleet(updated.find(f => f.id === fleet.id));
    setNewVLabel("");
    setAddMode(false);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitErr(false);

    const payload = {
      timestamp:               new Date().toISOString(),
      technicianName:          tech,
      fleetAccount:            fleet.name,
      vehiclesChecked:         vehicles.filter(v =>  vChecks[v.id]).map(v => v.label),
      vehiclesNotChecked:      vehicles.filter(v => !vChecks[v.id]).map(v => v.label),
      checklistItemsPassed:    CHECKLIST.filter(i =>  clChecks[i.id]).map(i => i.label),
      checklistItemsNotPassed: CHECKLIST.filter(i => !clChecks[i.id]).map(i => i.label),
      concernsNotes:           notes.trim(),
      finalStatus:             allPassed ? "Passed" : "Needs Review",
    };

    try {
      const res = await fetch(SUBMIT_URL, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setShowModal(false);
      setView("confirmed");
    } catch (err) {
      console.error("Submit error:", err);
      setSubmitErr(true);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Design tokens ─────────────────────────────────────────────────────────────
  const bg     = "#080808";
  const surf   = "#101010";
  const surf2  = "#161616";
  const bdr    = "#1d1d1d";
  const text   = "#f0f0f0";
  const muted  = "#404040";
  const muted2 = "#888";
  const green  = "#22c55e";
  const orange = "#f97316";
  const red    = "#ef4444";
  const font   = "'Inter Tight', 'Helvetica Neue', sans-serif";

  // ── Style helpers ─────────────────────────────────────────────────────────────
  const shell  = { fontFamily: font, background: bg, minHeight: "100vh", color: text, maxWidth: 480, margin: "0 auto", paddingBottom: 64 };
  const card   = { background: surf, border: `1px solid ${bdr}`, borderRadius: 12 };
  const inp    = { width: "100%", background: surf, border: `1px solid ${bdr}`, borderRadius: 10, padding: "12px 14px", color: text, fontSize: 15, fontFamily: font, boxSizing: "border-box", outline: "none" };
  const topBar = { padding: "14px 16px", borderBottom: `1px solid ${bdr}`, display: "flex", alignItems: "center", gap: 10, position: "sticky", top: 0, background: bg, zIndex: 10 };
  const slBase = { fontSize: 10, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: muted2 };

  // ── Shared components ─────────────────────────────────────────────────────────

  // Header: accepts an optional `right` slot for the Quick Complete button
  const Header = ({ onBack, title, sub, right }) => (
    <div style={topBar}>
      {onBack
        ? <button onClick={onBack} style={{ background: "none", border: "none", color: muted2, fontSize: 15, cursor: "pointer", padding: "4px 2px", flexShrink: 0, fontFamily: font }}>← Back</button>
        : <div style={{ width: 44 }} />}
      <div style={{ flex: 1, textAlign: "center", overflow: "hidden" }}>
        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: muted2, marginTop: 1 }}>{sub}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>
        {right ?? <div style={{ width: 44 }} />}
      </div>
    </div>
  );

  // Section header with optional count and "Check All" button
  const SecHead = ({ label, count, showCheckAll, onCheckAll }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "26px 0 10px" }}>
      <div style={slBase}>
        {label}
        {count != null && (
          <span style={{ color: green, marginLeft: 8, letterSpacing: 0, fontWeight: 800 }}>{count}</span>
        )}
      </div>
      {showCheckAll && (
        <button onClick={onCheckAll} style={{ padding: "6px 13px", background: "transparent", color: green, border: `1px solid ${green}38`, borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: font, whiteSpace: "nowrap", flexShrink: 0 }}>
          Check All
        </button>
      )}
    </div>
  );

  // Standard checkbox row — used on the main inspect page
  const CheckRow = ({ label, checked, onToggle }) => (
    <div onClick={onToggle} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 15px", background: checked ? "#061206" : surf, border: `1px solid ${checked ? green + "28" : bdr}`, borderRadius: 11, marginBottom: 7, cursor: "pointer", transition: "background 0.15s, border-color 0.15s" }}>
      <div style={{ width: 24, height: 24, borderRadius: 7, flexShrink: 0, border: `2px solid ${checked ? green : bdr}`, background: checked ? green : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
        {checked && <span style={{ color: "#fff", fontSize: 13, fontWeight: 800 }}>✓</span>}
      </div>
      <span style={{ fontSize: 15, color: checked ? green : text, lineHeight: 1.4, transition: "color 0.15s" }}>{label}</span>
    </div>
  );

  // Larger checkbox row — used inside the Quick Complete modal (iPad-optimized)
  const ModalCheckRow = ({ label, checked, onToggle }) => (
    <div onClick={onToggle} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 18px", background: checked ? "#061206" : bg, border: `1px solid ${checked ? green + "30" : bdr}`, borderRadius: 13, marginBottom: 9, cursor: "pointer", transition: "background 0.15s, border-color 0.15s" }}>
      <div style={{ width: 30, height: 30, borderRadius: 9, flexShrink: 0, border: `2.5px solid ${checked ? green : bdr}`, background: checked ? green : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.15s" }}>
        {checked && <span style={{ color: "#fff", fontSize: 15, fontWeight: 800 }}>✓</span>}
      </div>
      <span style={{ fontSize: 17, color: checked ? green : text, lineHeight: 1.4, transition: "color 0.15s" }}>{label}</span>
    </div>
  );

  const PrimaryBtn = ({ label, onClick, loading, mt }) => (
    <button onClick={loading ? undefined : onClick} style={{ display: "block", width: "100%", padding: "16px 20px", background: loading ? surf2 : text, color: loading ? muted : "#000", border: "none", borderRadius: 11, fontSize: 16, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", fontFamily: font, opacity: loading ? 0.6 : 1, marginTop: mt || 0, letterSpacing: "-0.01em" }}>
      {loading ? "Submitting…" : label}
    </button>
  );

  // ── Quick Complete modal ───────────────────────────────────────────────────────
  const QuickCompleteModal = () => (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.78)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "16px" }}>
      <div style={{ background: surf, border: `1px solid ${bdr}`, borderRadius: 20, width: "100%", maxWidth: 600, maxHeight: "90vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Modal header */}
        <div style={{ padding: "22px 26px 18px", borderBottom: `1px solid ${bdr}`, flexShrink: 0 }}>
          <div style={{ fontSize: 21, fontWeight: 800, letterSpacing: "-0.02em", color: text }}>Confirm Fleet Inspection</div>
          <div style={{ fontSize: 14, color: muted2, marginTop: 5 }}>
            {vehicles.length} vehicle{vehicles.length !== 1 ? "s" : ""} checked · {fleet?.name}
          </div>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "0 26px" }}>
          <div style={{ ...slBase, margin: "20px 0 12px" }}>Fleet Inspection</div>

          {CHECKLIST.map(item => (
            <ModalCheckRow
              key={item.id}
              label={item.label}
              checked={!!clChecks[item.id]}
              onToggle={() => setClChecks(p => ({ ...p, [item.id]: !p[item.id] }))}
            />
          ))}

          <div style={{ ...slBase, margin: "22px 0 12px" }}>Concerns / Notes</div>
          <textarea
            style={{ ...inp, height: 96, resize: "none", lineHeight: 1.65, fontSize: 16, borderRadius: 12 }}
            placeholder="Damage, unsafe item, vehicle not checked, customer items, anything unusual…"
            value={notes}
            onChange={e => setNotes(e.target.value)}
          />

          {/* Live status inside modal */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 4px" }}>
            <div style={{ fontSize: 14, color: muted2 }}>
              <span style={{ color: clDone === CHECKLIST.length ? green : text }}>{clDone}/{CHECKLIST.length}</span> items
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, padding: "4px 11px", borderRadius: 7, background: allPassed ? green + "18" : orange + "18", color: allPassed ? green : orange, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              {allPassed ? "Passes" : "Needs Review"}
            </div>
          </div>

          <div style={{ height: 8 }} />
        </div>

        {/* Modal footer */}
        <div style={{ padding: "16px 26px 22px", borderTop: `1px solid ${bdr}`, flexShrink: 0 }}>
          {submitErr && (
            <div style={{ background: "#180000", border: `1px solid ${red}28`, borderRadius: 10, padding: "13px 16px", marginBottom: 14 }}>
              <div style={{ fontSize: 15, color: red, fontWeight: 500 }}>Submission failed. Please try again.</div>
            </div>
          )}
          <div style={{ display: "flex", gap: 12 }}>
            <button
              onClick={() => { setShowModal(false); setSubmitErr(false); }}
              disabled={submitting}
              style={{ flex: "0 0 110px", padding: "15px 10px", background: "transparent", color: submitting ? muted : muted2, border: `1px solid ${bdr}`, borderRadius: 12, fontSize: 16, fontWeight: 600, cursor: submitting ? "not-allowed" : "pointer", fontFamily: font }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{ flex: 1, padding: "15px 20px", background: submitting ? surf2 : text, color: submitting ? muted : "#000", border: "none", borderRadius: 12, fontSize: 16, fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", fontFamily: font, letterSpacing: "-0.01em" }}
            >
              {submitting ? "Submitting…" : "Submit Fleet Inspection"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );

  // ── VIEW: HOME ────────────────────────────────────────────────────────────────
  if (view === "home") return (
    <div style={shell}>
      <div style={{ padding: "30px 20px 22px", borderBottom: `1px solid ${bdr}` }}>
        <div style={{ fontSize: 11, color: muted2, letterSpacing: "0.18em", textTransform: "uppercase", marginBottom: 8 }}>ZS Clean San Diego</div>
        <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1 }}>Fleet Inspection</div>
        <div style={{ fontSize: 13, color: muted2, marginTop: 6 }}>Post-service checklist · V3</div>
      </div>
      <div style={{ padding: "0 20px" }}>
        <div style={{ ...slBase, margin: "24px 0 10px" }}>Technician Name</div>
        <input style={inp} placeholder="Your name..." value={tech} onChange={e => { setTech(e.target.value); localStorage.setItem("zs_tech", e.target.value); }} />
        <div style={{ ...slBase, margin: "24px 0 10px" }}>Fleet Account</div>
        {fleets.map(f => (
          <div key={f.id} onClick={() => { if (!tech.trim()) return alert("Enter your name first."); startInspection(f); }} style={{ ...card, padding: "15px 16px", marginBottom: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>{f.name}</div>
              <div style={{ fontSize: 13, color: muted2, marginTop: 3 }}>{f.vehicles.length} vehicles</div>
            </div>
            <div style={{ color: muted2, fontSize: 22 }}>›</div>
          </div>
        ))}
      </div>
    </div>
  );

  // ── VIEW: INSPECT ─────────────────────────────────────────────────────────────
  if (view === "inspect") return (
    <div style={shell}>

      {/* Quick Complete modal — rendered above everything */}
      {showModal && <QuickCompleteModal />}

      <Header
        onBack={() => setView("home")}
        title={fleet.name}
        sub={tech}
        right={
          <button
            onClick={handleQuickComplete}
            style={{ padding: "9px 14px", background: text, color: bg, border: "none", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: font, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}
          >
            Quick Complete
          </button>
        }
      />

      <div style={{ padding: "0 20px" }}>

        {/* ── Vehicles ── */}
        <SecHead
          label="Vehicles"
          count={vDone > 0 ? `${vDone}/${vehicles.length}` : null}
          showCheckAll={!allVChecked}
          onCheckAll={checkAllVehicles}
        />

        {vehicles.map(v => (
          <CheckRow key={v.id} label={v.label} checked={!!vChecks[v.id]} onToggle={() => setVChecks(p => ({ ...p, [v.id]: !p[v.id] }))} />
        ))}

        {addMode ? (
          <div style={{ ...card, padding: "14px", marginTop: 4, marginBottom: 8 }}>
            <input autoFocus style={{ ...inp, marginBottom: 10 }} placeholder="Vehicle label (e.g. Truck #11)" value={newVLabel} onChange={e => setNewVLabel(e.target.value)} onKeyDown={e => e.key === "Enter" && addVehicle()} />
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={addVehicle} disabled={!newVLabel.trim()} style={{ flex: 1, padding: "11px", fontFamily: font, background: newVLabel.trim() ? text : surf2, color: newVLabel.trim() ? "#000" : muted, border: "none", borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: newVLabel.trim() ? "pointer" : "not-allowed" }}>Add</button>
              <button onClick={() => { setAddMode(false); setNewVLabel(""); }} style={{ flex: 1, padding: "11px", fontFamily: font, background: "transparent", color: muted2, border: `1px solid ${bdr}`, borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAddMode(true)} style={{ display: "block", width: "100%", marginTop: 4, padding: "12px 16px", background: "transparent", color: muted2, border: `1px solid ${bdr}`, borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: font }}>
            + Add Vehicle
          </button>
        )}

        {/* ── Fleet Inspection Checklist ── */}
        <SecHead
          label="Fleet Inspection"
          count={clDone > 0 ? `${clDone}/${CHECKLIST.length}` : null}
          showCheckAll={!allClChecked}
          onCheckAll={checkAllChecklist}
        />

        {CHECKLIST.map(item => (
          <CheckRow key={item.id} label={item.label} checked={!!clChecks[item.id]} onToggle={() => setClChecks(p => ({ ...p, [item.id]: !p[item.id] }))} />
        ))}

        {/* ── Concerns / Notes ── */}
        <div style={{ ...slBase, margin: "26px 0 10px" }}>Concerns / Notes</div>
        <textarea
          style={{ ...inp, height: 100, resize: "none", lineHeight: 1.65 }}
          placeholder="Damage, unsafe item, vehicle not checked, customer items, anything unusual…"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />

        {/* ── Status summary ── */}
        <div style={{ ...card, padding: "13px 16px", margin: "20px 0 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 14, color: muted2 }}>
            <span style={{ color: allVChecked  ? green : text }}>{vDone}/{vehicles.length}</span>
            {" vehicles · "}
            <span style={{ color: allClChecked ? green : text }}>{clDone}/{CHECKLIST.length}</span>
            {" items"}
          </div>
          <div style={{ fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, background: allPassed ? green + "18" : orange + "18", color: allPassed ? green : orange, letterSpacing: "0.04em", textTransform: "uppercase" }}>
            {allPassed ? "Passes" : "Needs Review"}
          </div>
        </div>

        {submitErr && !showModal && (
          <div style={{ background: "#180000", border: `1px solid ${red}28`, borderRadius: 10, padding: "12px 14px", marginBottom: 12 }}>
            <div style={{ fontSize: 15, color: red, fontWeight: 500 }}>Submission failed. Please try again.</div>
          </div>
        )}

        <PrimaryBtn label="Submit Fleet Inspection" loading={submitting} onClick={handleSubmit} />
      </div>
    </div>
  );

  // ── VIEW: CONFIRMED ───────────────────────────────────────────────────────────
  if (view === "confirmed") return (
    <div style={{ ...shell, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "0 32px", textAlign: "center" }}>
        <div style={{ width: 84, height: 84, borderRadius: "50%", background: green, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 38, color: "#000", fontWeight: 800, marginBottom: 24 }}>✓</div>
        <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", marginBottom: 8 }}>Fleet Complete</div>
        <div style={{ fontSize: 15, color: green, marginBottom: 22 }}>Fleet inspection submitted successfully.</div>
        <div style={{ fontSize: 16, color: muted2, marginBottom: 4 }}>{fleet?.name}</div>
        <div style={{ fontSize: 14, color: muted, marginBottom: 4 }}>Submitted by {tech}</div>
        <div style={{ fontSize: 13, color: muted, marginBottom: 52 }}>
          {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </div>
        <div style={{ width: "100%", maxWidth: 340 }}>
          <PrimaryBtn label="Start New Inspection" onClick={() => { setFleet(null); setVChecks({}); setClChecks({}); setNotes(""); setSubmitErr(false); setShowModal(false); setView("home"); }} />
        </div>
      </div>
    </div>
  );

  return null;
}
