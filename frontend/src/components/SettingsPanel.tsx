/**
 * SettingsPanel — Uses store for state. No prop drilling.
 */

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAppStore } from "../store";
import { useFocusTrap } from "../hooks/useFocusTrap";

export function SettingsPanel() {
  const isOpen = useAppStore(s => s.settingsOpen);
  const onClose = () => useAppStore.getState().setSettingsOpen(false);
  const geminiKey = useAppStore(s => s.geminiKey);
  // OpenRouter key kept in store for backend fallback but not shown in UI
  const setKeys = useAppStore(s => s.setKeys);
  const phase = useAppStore(s => s.businessTheme);
  const visualCount = useAppStore(s => s.visualCount);
  const turnCount = useAppStore(s => s.turnCount);

  const [gKey, setGKey] = useState(geminiKey);
  const [showG, setShowG] = useState(false);
  const trapRef = useFocusTrap(isOpen);

  const handleSave = () => { setKeys(gKey, ""); onClose(); };

  // ESC to close
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  const EyeBtn = ({ show, toggle }: { show: boolean; toggle: () => void }) => (
    <button onClick={toggle} aria-label={show ? "Hide key" : "Show key"} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", color: "var(--text-tertiary)", display: "flex" }}>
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
          <motion.div ref={trapRef} role="dialog" aria-modal="true" aria-label="Settings"
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            style={{ position: "fixed", top: 0, left: 0, bottom: 0, zIndex: 51, width: "min(380px, 88vw)", background: "var(--surface)", borderRight: "1px solid var(--border)", boxShadow: "4px 0 24px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column" }}>

            <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontFamily: "var(--font-body)", fontSize: "15px", fontWeight: 600, color: "var(--text)" }}>Settings</h2>
              <button onClick={onClose} aria-label="Close settings" style={{ width: "28px", height: "28px", borderRadius: "6px", background: "transparent", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div style={{ flex: 1, overflow: "auto", padding: "20px" }}>
              <Section title="API Keys">
                {[{ label: "Gemini API Key", val: gKey, set: setGKey, show: showG, toggle: () => setShowG(!showG) }].map(f => (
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
                {[{ label: "Voice", value: "Gemini 3.1 Flash Live" }, { label: "Visuals", value: "Gemini 3.1 Flash" },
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
              <div style={{ display: "flex", gap: "10px" }}>
                <SocialLink href="https://github.com/breeznik" d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                <SocialLink href="https://www.linkedin.com/in/nikhil-rao-ai-agent-dev/" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                <SocialLink href="https://twitter.com/breezenik" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                <SocialLink href="https://www.instagram.com/breeze.builds/" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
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

function SocialLink({ href, d }: { href: string; d: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" style={{ color: "var(--text-ghost)", transition: "color 0.2s", display: "flex" }}
      onMouseEnter={e => e.currentTarget.style.color = "var(--text-secondary)"}
      onMouseLeave={e => e.currentTarget.style.color = "var(--text-ghost)"}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d={d}/></svg>
    </a>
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
