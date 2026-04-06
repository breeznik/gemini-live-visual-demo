/**
 * MeshBlob — Gradient mesh orb with dark core on light backgrounds.
 * Colors glow FROM darkness, creating depth and luminosity.
 */

import type { CallPhase } from "../types";

interface Props {
  phase: CallPhase;
  size?: "normal" | "small";
}

const COLORS: Record<CallPhase, [string, string, string]> = {
  idle:       ["#a5b4fc", "#6366f1", "#3730a3"],
  connecting: ["#a5b4fc", "#6366f1", "#3730a3"],
  listening:  ["#93c5fd", "#3b82f6", "#1e40af"],
  thinking:   ["#d8b4fe", "#a855f7", "#6d28d9"],
  speaking:   ["#6ee7b7", "#10b981", "#047857"],
  error:      ["#fca5a5", "#ef4444", "#991b1b"],
};

const SPEEDS: Record<CallPhase, [number, number, number]> = {
  idle:       [8, 9, 10],
  connecting: [6, 7, 8],
  listening:  [4.5, 5, 5.5],
  thinking:   [3, 3.3, 3.6],
  speaking:   [4.5, 5, 5.5],
  error:      [2, 2, 2],
};

const ANIM: Record<CallPhase, string> = {
  idle: "idle", connecting: "idle", listening: "listen",
  thinking: "think", speaking: "speak", error: "error",
};

export function MeshBlob({ phase, size = "normal" }: Props) {
  const [c1, c2, c3] = COLORS[phase];
  const [s1, s2, s3] = SPEEDS[phase];
  const anim = ANIM[phase];
  const dim = size === "small" ? 48 : 120;

  return (
    <div style={{
      position: "relative", width: dim, height: dim,
      borderRadius: "50%", overflow: "hidden",
      background: "#1a1a2e",
      boxShadow: `
        0 0 0 1px rgba(255,255,255,0.06),
        0 4px 20px rgba(0,0,0,0.15),
        0 0 40px ${c2}30
      `,
      transition: "box-shadow 0.6s ease",
    }}>
      {/* Three animated gradient layers */}
      <div style={{
        position: "absolute", inset: "-30%", borderRadius: "50%",
        background: `radial-gradient(ellipse at 30% 35%, ${c1}, ${c1}66 45%, transparent 70%)`,
        filter: "blur(6px)", mixBlendMode: "screen", opacity: 0.9,
        animation: `orb-a-${anim} ${s1}s ease-in-out infinite`,
        transition: "background 0.6s ease",
      }} />
      <div style={{
        position: "absolute", inset: "-30%", borderRadius: "50%",
        background: `radial-gradient(ellipse at 70% 30%, ${c2}, ${c2}55 45%, transparent 65%)`,
        filter: "blur(6px)", mixBlendMode: "screen", opacity: 0.8,
        animation: `orb-b-${anim} ${s2}s ease-in-out infinite`,
        transition: "background 0.6s ease",
      }} />
      <div style={{
        position: "absolute", inset: "-30%", borderRadius: "50%",
        background: `radial-gradient(ellipse at 50% 65%, ${c3}, ${c3}44 45%, transparent 60%)`,
        filter: "blur(6px)", mixBlendMode: "screen", opacity: 0.7,
        animation: `orb-c-${anim} ${s3}s ease-in-out infinite`,
        transition: "background 0.6s ease",
      }} />

      {/* Inner glow */}
      <div style={{
        position: "absolute", inset: "20%", borderRadius: "50%",
        background: `radial-gradient(circle, ${c1}22 0%, transparent 70%)`,
        pointerEvents: "none",
      }} />
    </div>
  );
}
