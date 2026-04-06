import { useState } from "react";
import { motion } from "framer-motion";
import { MeshBlob } from "./MeshBlob";
import { useAppStore } from "../store";

const ease = [0.16, 1, 0.3, 1] as const;

export function KeySetup() {
  const setKeys = useAppStore((s) => s.setKeys);
  const [geminiKey, setGeminiKey] = useState(useAppStore.getState().geminiKey);
  const [openrouterKey, setOpenrouterKey] = useState(useAppStore.getState().openrouterKey);
  const [focused, setFocused] = useState<string | null>(null);
  const ready = geminiKey.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setKeys(geminiKey.trim(), openrouterKey.trim());
  };

  return (
    <div style={{
      width: "100%", height: "100%",
      display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--bg)", padding: "24px",
    }}>
      <div style={{
        position: "absolute", width: "500px", height: "500px",
        left: "50%", top: "35%", transform: "translate(-50%, -50%)",
        background: "radial-gradient(circle, rgba(79,70,229,0.05) 0%, transparent 60%)",
        pointerEvents: "none",
      }} />

      <motion.form
        onSubmit={handleSubmit}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease }}
        style={{ width: "100%", maxWidth: "380px", position: "relative", zIndex: 1 }}
      >
        <motion.div
          style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "40px" }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.6 }}
        >
          <MeshBlob phase="idle" size="small" />
          <h1 style={{ fontFamily: "var(--font-display)", fontSize: "2.2rem", fontWeight: 300, color: "var(--text)", letterSpacing: "-0.02em", marginTop: "16px" }}>Velo</h1>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--text-tertiary)", marginTop: "4px" }}>AI Voice Consultant Demo</p>
        </motion.div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {[
            { id: "gemini", label: "Gemini API Key", value: geminiKey, set: setGeminiKey, placeholder: "AIza...", req: true },
            { id: "openrouter", label: "OpenRouter Key", value: openrouterKey, set: setOpenrouterKey, placeholder: "sk-or-...", req: false },
          ].map((f, i) => (
            <motion.div key={f.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.1, ease }}>
              <label style={{
                fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 500,
                color: focused === f.id ? "var(--text)" : "var(--text-secondary)",
                display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px", transition: "color 0.2s",
              }}>
                {f.label}
                {f.req && <span style={{ fontSize: "10px", color: "var(--accent)", fontWeight: 400 }}>required</span>}
              </label>
              <input
                type="password" value={f.value} onChange={e => f.set(e.target.value)}
                onFocus={() => setFocused(f.id)} onBlur={() => setFocused(null)}
                placeholder={f.placeholder}
                style={{
                  width: "100%", padding: "11px 14px", fontFamily: "var(--font-mono)", fontSize: "13px",
                  background: "var(--surface)", border: `1px solid ${focused === f.id ? "var(--accent)" : "var(--border)"}`,
                  borderRadius: "10px", color: "var(--text)", outline: "none",
                  transition: "border-color 0.2s, box-shadow 0.2s",
                  boxShadow: focused === f.id ? "0 0 0 3px var(--accent-soft)" : "none",
                }}
              />
            </motion.div>
          ))}
        </div>

        <motion.button type="submit" disabled={!ready} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }}
          whileHover={ready ? { scale: 1.02, boxShadow: "0 0 20px var(--accent-glow)" } : {}}
          whileTap={ready ? { scale: 0.98 } : {}}
          style={{
            width: "100%", marginTop: "28px", padding: "12px",
            fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500,
            background: ready ? "var(--accent)" : "var(--bg-warm)", color: ready ? "#fff" : "var(--text-ghost)",
            border: "none", borderRadius: "10px", cursor: ready ? "pointer" : "default", transition: "all 0.3s var(--ease)",
          }}>
          {ready ? "Launch Experience" : "Enter your Gemini key to start"}
        </motion.button>

        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }}
          style={{ textAlign: "center", marginTop: "16px", fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--text-ghost)" }}>
          Keys stay in your browser. Sent directly to API providers.
        </motion.p>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.65 }} style={{ textAlign: "center", marginTop: "32px" }}>
          <a href="https://github.com/breeznik" target="_blank" rel="noopener"
            style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--text-ghost)", textDecoration: "none" }}>
            Built by <span style={{ color: "var(--accent)" }}>Nikhil Rao</span>
          </a>
        </motion.div>
      </motion.form>
    </div>
  );
}
