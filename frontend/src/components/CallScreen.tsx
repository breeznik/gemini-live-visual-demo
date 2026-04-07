/**
 * CallScreen — Unified experience: key setup, idle, active call.
 * No page swaps. Everything animates in place.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MeshBlob } from "./MeshBlob";
import { VisualRenderer } from "./VisualRenderer";
import { SettingsPanel } from "./SettingsPanel";
import { useScreenRecorder } from "../hooks/useScreenRecorder";
import { useAppStore } from "../store";
import type { VoiceSession } from "../types";

interface Props {
  session: VoiceSession;
}

const PHASE_LABEL: Record<string, string> = {
  idle: "", connecting: "Connecting...", listening: "Listening",
  thinking: "Thinking", speaking: "Speaking", error: "Something went wrong",
};

const PHASE_DOT: Record<string, string> = {
  idle: "transparent", connecting: "#6366f1", listening: "#3b82f6",
  thinking: "#a855f7", speaking: "#16a34a", error: "#ef4444",
};

const ease = [0.16, 1, 0.3, 1] as const;

export function CallScreen({ session }: Props) {
  const { callPhase: phase, audioLevel, voiceMessages: messages, streamingText, activeVisual: visual, contactMessage, lastError: error, startCall, endCall, dismissContact } = session;

  // Store
  const keysReady = useAppStore(s => s.keysReady);
  const dark = useAppStore(s => s.dark);
  const toggleDark = useAppStore(s => s.toggleDark);
  const setSettingsOpen = useAppStore(s => s.setSettingsOpen);
  const setBusinessTheme = useAppStore(s => s.setBusinessTheme);
  const incrementVisuals = useAppStore(s => s.incrementVisuals);
  const incrementTurns = useAppStore(s => s.incrementTurns);
  const resetStats = useAppStore(s => s.resetStats);
  const setKeys = useAppStore(s => s.setKeys);

  // Key setup inline state
  const [gKey, setGKey] = useState(useAppStore.getState().geminiKey);
  const [oKey] = useState(useAppStore.getState().openrouterKey);
  const [focused, setFocused] = useState<string | null>(null);
  const keyReady = gKey.trim().length > 0;
  const handleKeySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyReady) return;
    setKeys(gKey.trim(), oKey.trim());
  };

  // Recording
  const { isRecording, duration, startRecording, stopRecording } = useScreenRecorder();
  const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // Share
  const [copied, setCopied] = useState(false);
  const handleShare = useCallback(async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Velo — AI Voice Demo", url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Fallback
      const input = document.createElement("input");
      input.value = window.location.href;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, []);

  // State derivations
  const isActive = phase !== "idle" && phase !== "error";
  const showSetup = !keysReady;
  const hasVisual = visual !== null;
  const transcriptRef = useRef<HTMLDivElement>(null);

  // Transcript text
  const displayText = streamingText || messages.filter(m => m.role === "agent").slice(-1)[0]?.text || "";
  const prevTextRef = useRef("");
  useEffect(() => { if (displayText) prevTextRef.current = displayText; }, [displayText]);
  const shownText = displayText || prevTextRef.current;
  const textVisible = !!displayText;

  useEffect(() => {
    requestAnimationFrame(() => {
      if (transcriptRef.current) transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    });
  }, [shownText]);

  // Track stats via store
  useEffect(() => { if (visual) incrementVisuals(); }, [visual, incrementVisuals]);
  useEffect(() => { if (phase === "listening") incrementTurns(); }, [phase, incrementTurns]);
  useEffect(() => { if (phase === "connecting") resetStats(); }, [phase, resetStats]);

  // Detect business theme
  useEffect(() => {
    const text = (visual?.title || "") + messages.map(m => m.text).join(" ");
    const l = text.toLowerCase();
    if (l.includes("meridian") || l.includes("hotel") || l.includes("room")) setBusinessTheme("hotel");
    else if (l.includes("flowdesk") || l.includes("saas") || l.includes("project")) setBusinessTheme("saas");
    else if (l.includes("nori") || l.includes("restaurant") || l.includes("sushi")) setBusinessTheme("restaurant");
    else setBusinessTheme(null);
  }, [visual, messages, setBusinessTheme]);

  return (
    <div style={{
      width: "100%", height: "100vh",
      display: "flex", flexDirection: "column", alignItems: "center",
      background: "var(--bg)", position: "relative",
      overflow: showSetup ? "auto" : "hidden",
      transition: "background 0.6s var(--ease)",
    }}>
      {/* Ambient glow */}
      <div style={{
        position: "absolute", width: "50vw", height: "50vw", maxWidth: "400px", maxHeight: "400px",
        left: "50%", top: isActive && hasVisual ? "0%" : "20%",
        transform: "translateX(-50%)",
        background: "radial-gradient(circle, var(--accent-glow) 0%, transparent 65%)",
        pointerEvents: "none", transition: "top 1s var(--ease), background 0.8s ease",
      }} />

      {/* Top bar */}
      <motion.div
        animate={{ opacity: keysReady ? 1 : 0 }}
        transition={{ duration: 0.4 }}
        style={{ position: "absolute", top: "12px", right: "12px", zIndex: 30, display: "flex", gap: "6px", pointerEvents: keysReady ? "auto" : "none" }}>
        <TopButton onClick={isRecording ? stopRecording : startRecording} title={isRecording ? "Stop recording" : "Record"}>
          {isRecording ? (
            <><div style={{ width: 8, height: 8, borderRadius: "2px", background: "#ef4444", animation: "phase-breathe 1.5s ease-in-out infinite" }} />
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "#ef4444", fontWeight: 500 }}>{formatDuration(duration)}</span></>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4" fill="var(--text-secondary)" stroke="none"/></svg>
          )}
        </TopButton>
        <TopButton onClick={toggleDark} title={dark ? "Light mode" : "Dark mode"}>
          {dark
            ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5" strokeLinecap="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
          }
        </TopButton>
        <TopButton onClick={handleShare} title={copied ? "Copied!" : "Share"}>
          {copied
            ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
            : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
          }
        </TopButton>
      </motion.div>

      {/* Orb -- always visible, smoothly repositions */}
      <motion.div
        animate={{ paddingTop: isActive && hasVisual ? "16px" : isActive ? "12vh" : showSetup ? "clamp(24px, 6vh, 80px)" : "16vh" }}
        transition={{ duration: 0.8, ease }}
        style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0, zIndex: 10 }}>
        <motion.div
          animate={{ scale: phase === "listening" ? 1 + audioLevel * 0.05 : 1 }}
          transition={{ duration: 0.05 }}
          whileHover={phase === "idle" && keysReady ? { scale: 1.06 } : {}}
          whileTap={phase === "idle" && keysReady ? { scale: 0.96 } : {}}
          onClick={phase === "idle" && keysReady || phase === "error" ? startCall : undefined}
          style={{ cursor: (phase === "idle" && keysReady) || phase === "error" ? "pointer" : "default" }}>
          <MeshBlob phase={error ? "error" : phase} size={isActive && hasVisual ? "small" : showSetup ? "small" : "normal"} />
        </motion.div>
        <motion.p style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--text-tertiary)", marginTop: "10px", letterSpacing: "0.05em", textTransform: "uppercase", minHeight: "16px", transition: "color 0.3s" }}>
          {error ? "Something went wrong" : PHASE_LABEL[phase] || ""}
        </motion.p>
        {isActive && <div style={{ width: 5, height: 5, borderRadius: "50%", marginTop: "4px", background: PHASE_DOT[phase] || "transparent", animation: "phase-breathe 2s ease-in-out infinite", boxShadow: `0 0 8px ${(PHASE_DOT[phase] || "transparent")}55`, transition: "background 0.3s" }} />}
      </motion.div>

      {/* Key setup form (inline, fades out when keys are set) */}
      <AnimatePresence mode="wait">
        {showSetup && (
          <motion.form
            key="setup"
            onSubmit={handleKeySubmit}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, ease }}
            style={{ width: "100%", maxWidth: "360px", padding: "0 24px", paddingBottom: "60px", zIndex: 10 }}>
            <div style={{ textAlign: "center", marginBottom: "16px" }}>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.6rem, 3.5vw, 2.2rem)", fontWeight: 300, color: "var(--text)", letterSpacing: "-0.02em" }}>Velo</h1>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-tertiary)", marginTop: "2px" }}>AI Business Consultant Demo</p>
            </div>

            <p style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--text-tertiary)", lineHeight: 1.5, textAlign: "center", marginBottom: "16px" }}>
              Just one API key needed. It stays in your browser, sent directly to Google.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {[
                { id: "gemini", label: "Gemini API Key", value: gKey, set: setGKey, placeholder: "AIza...", req: true, desc: "Powers voice and visuals", link: "https://aistudio.google.com/apikey" },
              ].map((f) => (
                <div key={f.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <label style={{
                      fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 500,
                      color: focused === f.id ? "var(--text)" : "var(--text-secondary)",
                      display: "flex", alignItems: "center", gap: "6px", transition: "color 0.2s",
                    }}>
                      {f.label}
                      {f.req ? <span style={{ fontSize: "9px", color: "var(--accent)", fontWeight: 400 }}>required</span>
                             : <span style={{ fontSize: "9px", color: "var(--text-ghost)", fontWeight: 400 }}>optional</span>}
                    </label>
                    <a href={f.link} target="_blank" rel="noopener" style={{ fontFamily: "var(--font-body)", fontSize: "10px", color: "var(--accent)", textDecoration: "none" }}>Get one</a>
                  </div>
                  <input
                    type="password" value={f.value} onChange={e => f.set(e.target.value)}
                    onFocus={() => setFocused(f.id)} onBlur={() => setFocused(null)}
                    placeholder={f.placeholder}
                    style={{
                      width: "100%", padding: "10px 12px", fontFamily: "var(--font-mono)", fontSize: "12px",
                      background: "var(--surface)", border: `1px solid ${focused === f.id ? "var(--accent)" : "var(--border)"}`,
                      borderRadius: "8px", color: "var(--text)", outline: "none",
                      transition: "border-color 0.2s, box-shadow 0.2s",
                      boxShadow: focused === f.id ? "0 0 0 3px var(--accent-soft)" : "none",
                    }}
                  />
                  <p style={{ fontFamily: "var(--font-body)", fontSize: "10px", color: "var(--text-ghost)", marginTop: "3px", paddingLeft: "2px" }}>{f.desc}</p>
                </div>
              ))}
            </div>

            <motion.button type="submit" disabled={!keyReady}
              whileHover={keyReady ? { scale: 1.02, boxShadow: "0 0 20px var(--accent-glow)" } : {}}
              whileTap={keyReady ? { scale: 0.98 } : {}}
              style={{
                width: "100%", marginTop: "16px", padding: "11px",
                fontFamily: "var(--font-body)", fontSize: "14px", fontWeight: 500,
                background: keyReady ? "var(--accent)" : "var(--bg-warm)", color: keyReady ? "#fff" : "var(--text-ghost)",
                border: "none", borderRadius: "10px", cursor: keyReady ? "pointer" : "default", transition: "all 0.3s var(--ease)",
              }}>
              {keyReady ? "Launch Experience" : "Enter your Gemini key to start"}
            </motion.button>

            {/* spacer for bottom bar */}
          </motion.form>
        )}
      </AnimatePresence>

      {/* Brand + Start (idle, keys ready) */}
      <AnimatePresence>
        {!showSetup && phase === "idle" && (
          <motion.div
            key="brand"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.5, ease }}
            style={{ textAlign: "center", zIndex: 10, marginTop: "16px" }}>
            <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.8rem, 4vw, 2.4rem)", fontWeight: 300, color: "var(--text)", letterSpacing: "-0.02em" }}>Velo</h1>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--text-tertiary)", marginTop: "4px" }}>AI Business Consultant Demo</p>
            <motion.button onClick={startCall} whileHover={{ scale: 1.03, boxShadow: "0 0 20px var(--accent-glow)" }} whileTap={{ scale: 0.97 }}
              style={{ marginTop: "24px", padding: "11px 28px", fontFamily: "var(--font-body)", fontSize: "13px", fontWeight: 500, background: "var(--accent)", color: "#fff", border: "none", borderRadius: "999px", cursor: "pointer" }}>
              Start Conversation
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visual */}
      <motion.div animate={{ opacity: isActive ? 1 : 0, flex: isActive ? 1 : 0 }} transition={{ duration: 0.5, ease }}
        style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "100%", padding: "8px 16px", overflowY: "auto", minHeight: 0 }}>
        <VisualRenderer visual={visual} direction={1} />
      </motion.div>

      {/* Bottom dock (active) */}
      <motion.div animate={{ opacity: isActive ? 1 : 0, y: isActive ? 0 : 20 }} transition={{ duration: 0.4, ease }}
        style={{ width: "100%", flexShrink: 0, zIndex: 20, display: "flex", flexDirection: "column", alignItems: "center", padding: "0 16px", paddingBottom: "max(12px, env(safe-area-inset-bottom, 12px))", gap: "8px", pointerEvents: isActive ? "auto" : "none" }}>
        <motion.div animate={{ opacity: textVisible ? 0.8 : 0, y: textVisible ? 0 : 4 }} transition={{ duration: 0.4, ease }}
          style={{ width: "min(460px, 90vw)", background: "var(--surface)", borderRadius: "12px", border: "1px solid var(--border)", overflow: "hidden" }}>
          <div ref={transcriptRef} className="transcript-box" style={{ padding: "8px 14px" }}>
            <p style={{ fontFamily: "var(--font-body)", fontSize: "12px", color: "var(--text-secondary)", lineHeight: 1.6, textAlign: "left" }}>
              {shownText}
              {streamingText && <span style={{ display: "inline-block", width: "2px", height: "13px", background: "var(--accent)", marginLeft: "3px", verticalAlign: "text-bottom", borderRadius: "1px", animation: "cursor-blink 1s ease-in-out infinite", opacity: 0.7 }} />}
            </p>
          </div>
        </motion.div>
        {isActive && (
          <motion.button onClick={endCall} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            style={{ width: "38px", height: "38px", borderRadius: "50%", background: "#ef4444", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 8px rgba(239,68,68,0.15)" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </motion.button>
        )}
      </motion.div>

      {/* Bottom bar -- always visible (fades between states) */}
      <div style={{
        position: "absolute", bottom: "12px", left: "12px", right: "12px", zIndex: 30,
        display: "flex", justifyContent: "space-between", alignItems: "center",
        pointerEvents: isActive ? "none" : "auto",
        opacity: isActive ? 0 : 1, transition: "opacity 0.4s",
      }}>
        <button onClick={() => setSettingsOpen(true)} aria-label="Settings" style={{ width: "36px", height: "36px", borderRadius: "10px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "var(--shadow-sm)", pointerEvents: "auto" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontFamily: "var(--font-body)", fontSize: "11px", color: "var(--text-tertiary)" }}>
            Built by <a href="https://www.linkedin.com/in/nikhil-rao-ai-agent-dev/" target="_blank" rel="noopener" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 500 }}>Nikhil Rao</a>
          </span>
          <div style={{ display: "flex", gap: "6px" }}>
            <SocialIcon href="https://github.com/breeznik" d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            <SocialIcon href="https://www.linkedin.com/in/nikhil-rao-ai-agent-dev/" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" hover="#0077b5" />
            <SocialIcon href="https://twitter.com/breezenik" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            <SocialIcon href="https://www.instagram.com/breeze.builds/" d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" hover="#e1306c" />
          </div>
        </div>
      </div>

      {/* Settings gear (active call) */}
      {isActive && (
        <button onClick={() => setSettingsOpen(true)} aria-label="Settings" style={{ position: "absolute", bottom: "12px", left: "12px", zIndex: 30, width: "32px", height: "32px", borderRadius: "8px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.5 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
      )}

      {/* Settings panel */}
      <SettingsPanel />

      {/* Contact message card */}
      <AnimatePresence>
        {contactMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease }}
            style={{
              position: "absolute", bottom: "100px", left: "50%", transform: "translateX(-50%)",
              zIndex: 40, width: "min(400px, 88vw)",
              background: "var(--surface)", border: "1px solid var(--border)",
              borderRadius: "14px", padding: "16px 18px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 0 0 1px var(--border)",
            }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
                </svg>
                <span style={{ fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 600, color: "var(--text)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  Message for Nikhil
                </span>
              </div>
              <button onClick={dismissContact} style={{ background: "none", border: "none", cursor: "pointer", padding: "2px", color: "var(--text-tertiary)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            {contactMessage.context && contactMessage.context !== "general" && (
              <span style={{
                display: "inline-block", fontFamily: "var(--font-mono)", fontSize: "10px",
                color: "var(--accent)", background: "var(--accent-glow)", padding: "2px 8px",
                borderRadius: "4px", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em",
              }}>
                {contactMessage.context}
              </span>
            )}
            <p style={{ fontFamily: "var(--font-body)", fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.6, margin: "0 0 14px" }}>
              {contactMessage.message}
            </p>
            <a
              href={`mailto:nikhil.rao.code@gmail.com?subject=${encodeURIComponent(`Velo Demo — ${contactMessage.context || "Message"}`)}&body=${encodeURIComponent(contactMessage.message)}`}
              target="_blank" rel="noopener"
              style={{
                display: "inline-flex", alignItems: "center", gap: "6px",
                padding: "8px 16px", fontFamily: "var(--font-body)", fontSize: "12px", fontWeight: 500,
                background: "var(--accent)", color: "#fff", borderRadius: "8px", textDecoration: "none",
                transition: "opacity 0.2s",
              }}
              onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
              onMouseLeave={e => (e.currentTarget.style.opacity = "1")}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>
              </svg>
              Send via Email
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error retry */}
      {error && (
        <motion.button onClick={startCall} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          style={{ position: "absolute", bottom: "25%", zIndex: 30, padding: "10px 24px", fontFamily: "var(--font-body)", fontSize: "13px", background: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: "8px", cursor: "pointer" }}>
          Try Again
        </motion.button>
      )}
    </div>
  );
}

function TopButton({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <motion.button onClick={onClick} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} title={title} aria-label={title}
      style={{ height: "32px", minWidth: "32px", padding: "0 8px", borderRadius: "8px", background: "var(--surface)", border: "1px solid var(--border)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", boxShadow: "var(--shadow-sm)" }}>
      {children}
    </motion.button>
  );
}

function SocialIcon({ href, d, hover }: { href: string; d: string; hover?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener" style={{ color: "var(--text-ghost)", transition: "color 0.2s", display: "flex" }}
      onMouseEnter={e => e.currentTarget.style.color = hover || "var(--text-secondary)"}
      onMouseLeave={e => e.currentTarget.style.color = "var(--text-ghost)"}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d={d}/></svg>
    </a>
  );
}
