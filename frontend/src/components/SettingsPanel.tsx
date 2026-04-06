/**
 * SettingsPanel — Uses store for state. No prop drilling.
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store";

export function SettingsPanel() {
  const isOpen = useAppStore(s => s.settingsOpen);
  const onClose = () => useAppStore.getState().setSettingsOpen(false);
  const geminiKey = useAppStore(s => s.geminiKey);
  const openrouterKey = useAppStore(s => s.openrouterKey);
  const setKeys = useAppStore(s => s.setKeys);
  const phase = useAppStore(s => s.businessTheme);
  const visualCount = useAppStore(s => s.visualCount);
  const turnCount = useAppStore(s => s.turnCount);

  const [gKey, setGKey] = useState(geminiKey);
  const [oKey, setOKey] = useState(openrouterKey);
  const [showG, setShowG] = useState(false);
  const [showO, setShowO] = useState(false);

  const handleSave = () => { setKeys(gKey, oKey); onClose(); };

  const EyeBtn = ({ show, toggle }: { show: boolean; toggle: () => void }) => (
    <button onClick={toggle} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", color: "var(--text-tertiary)", display: "flex" }}>
      {show
        ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
        : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
      }
    </button>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
            style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.12)", backdropFilter: "blur(2px)" }} />
          <motion.div initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            style={{ position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 51, width: "min(380px, 88vw)", background: "var(--surface)", borderRight: "1px solid var(--border)", boxShadow: "4px 0 24px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column" }}>

            <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontFamily: "var(--font-body)", fontSize: "15px", fontWeight: 600, color: "var(--text)" }}>Settings</h2>
              <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "6px", background: "transparent", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div style={{ flex: 1, overflow: "auto", padding: "20px" }}>
              <Section title="API Keys">
                {[{ label: "Gemini", val: gKey, set: setGKey, show: showG, toggle: () => setShowG(!showG) },
                  { label: "OpenRouter", val: oKey, set: setOKey, show: showO, toggle: () => setShowO(!showO) }].map(f => (
                  <div key={f.label} style={{ marginBottom: "12px" }}>
                    <label style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-secondary)", display: "block", marginBottom: "4px" }}>{f.label}</label>
                    <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                      <input type={f.show ? "text" : "password"} value={f.val} onChange={e => f.set(e.target.value)}
                        style={{ flex: 1, padding: "8px 12px", fontFamily: "var(--font-mono)", fontSize: "12px", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "8px", color: "var(--text)", outline: "none" }} />
                      <EyeBtn show={f.show} toggle={f.toggle} />
                    </div>
                  </div>
                ))}
                <button onClick={handleSave} style={{ padding: "8px 16px", fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 500, background: "var(--accent)", color: "#fff", border: "none", borderRadius: "8px", cursor: "pointer" }}>Save</button>
              </Section>

              <Section title="Live Stats">
                {[{ label: "Connection", value: phase ? "Active" : "Idle", dot: phase ? "#16a34a" : "#6b7280" },
                  { label: "Business Mode", value: phase || "None" },
                  { label: "Turns", value: String(turnCount) },
                  { label: "Visuals", value: String(visualCount) }].map(s => (
                  <Row key={s.label} label={s.label} value={s.value} dot={"dot" in s ? s.dot : undefined} />
                ))}
              </Section>

              <Section title="Under the Hood">
                {[{ label: "Voice", value: "Gemini 3.1 Flash Live" }, { label: "Visuals", value: "GPT-5.2 Codex" },
                  { label: "Audio In", value: "16kHz int16 PCM" }, { label: "Audio Out", value: "24kHz int16 PCM" },
                  { label: "Backend", value: "FastAPI + Python" }, { label: "Frontend", value: "React + Framer Motion" },
                  { label: "Protocol", value: "WebSocket" }].map(s => (
                  <Row key={s.label} label={s.label} value={s.value} />
                ))}
              </Section>
            </div>

            <div style={{ padding: "16px 20px", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-secondary)" }}>
                Built by <span style={{ color: "var(--accent)", fontWeight: 500 }}>Nikhil Rao</span>
              </span>
              <div style={{ display: "flex", gap: "12px" }}>
                {[{ href: "https://github.com/breeznik", icon: "github" },
                  { href: "https://www.linkedin.com/in/nikhil-rao-ai-agent-dev/", icon: "linkedin" },
                  { href: "https://twitter.com/breezenik", icon: "x" },
                  { href: "https://www.instagram.com/breeze.builds/", icon: "instagram" }].map(s => (
                  <a key={s.icon} href={s.href} target="_blank" rel="noopener" style={{ color: "var(--text-ghost)", fontSize: "11px", fontFamily: "var(--font-mono)", textDecoration: "none" }}>{s.icon}</a>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "24px" }}>
      <h3 style={{ fontFamily: "var(--font-body)", fontSize: "11px", fontWeight: 600, color: "var(--text-tertiary)", letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: "12px" }}>{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--border)" }}>
      <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
        {dot && <span style={{ width: 6, height: 6, borderRadius: "50%", background: dot, display: "inline-block" }} />}
        {label}
      </span>
      <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "var(--text)" }}>{value}</span>
    </div>
  );
}
