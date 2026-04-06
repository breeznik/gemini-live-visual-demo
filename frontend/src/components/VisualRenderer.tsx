/**
 * VisualRenderer — Rich, animated visual cards with glass morphism.
 * Per-layout animations. Contextual accent colors. Carousel transitions.
 */

import { motion, AnimatePresence } from "framer-motion";
import type { VisualCard, CardItem } from "../types";

interface Props {
  visual: VisualCard | null;
  direction?: 1 | -1; // 1 = enter from right, -1 = from left
}

// Slide transition for carousel feel
const slideVariants = {
  enter: (dir: number) => ({ x: dir * 60, opacity: 0, scale: 0.97, filter: "blur(4px)" }),
  center: { x: 0, opacity: 1, scale: 1, filter: "blur(0px)" },
  exit: (dir: number) => ({ x: dir * -60, opacity: 0, scale: 0.97, filter: "blur(4px)" }),
};

const stagger = (i: number, base = 0.08) => ({ delay: i * base });

const spring = { type: "spring" as const, stiffness: 400, damping: 25 };

export function VisualRenderer({ visual, direction = 1 }: Props) {
  if (!visual) return null;

  return (
    <AnimatePresence mode="wait" custom={direction}>
      <motion.div
        key={visual.title + visual.layout}
        custom={direction}
        variants={slideVariants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        style={{ width: "100%", maxWidth: "min(1200px, 92vw)", padding: "0 24px" }}
      >
        {/* Centered content container */}
        <div style={{ padding: "4px 0", maxWidth: "560px", margin: "0 auto" }}>
          {visual.title && (
            <motion.h3
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.05 }}
              style={{
                fontFamily: "var(--font-display)", fontSize: "1.3rem", fontWeight: 400,
                color: "var(--text)", textAlign: "center", marginBottom: "2px",
                lineHeight: 1.3,
              }}
            >{visual.title}</motion.h3>
          )}
          {visual.subtitle && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              style={{
                fontFamily: "var(--font-body)", fontSize: "12px",
                color: "var(--text-tertiary)", textAlign: "center", marginBottom: "16px",
              }}
            >{visual.subtitle}</motion.p>
          )}

          {/* Layout */}
          <LayoutRouter visual={visual} />

          {/* Footer */}
          {visual.footer && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              style={{
                fontFamily: "var(--font-body)", fontSize: "11px",
                color: "var(--text-tertiary)", textAlign: "center",
                marginTop: "14px", lineHeight: 1.5,
                borderTop: "1px solid var(--border)", paddingTop: "12px",
              }}
            >{visual.footer}</motion.p>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

function LayoutRouter({ visual }: { visual: VisualCard }) {
  const { items } = visual;
  const layout = visual.layout?.toLowerCase() || "grid";
  switch (layout) {
    case "badges": case "pricing": case "prices": case "tiers": return <Badges items={items} />;
    case "grid": case "features": case "overview": case "icons": return <Grid items={items} />;
    case "timeline": case "steps": case "process": case "flow": return <Timeline items={items} />;
    case "info": case "details": case "specs": case "hours": case "facts": return <Info items={items} badge={visual.badge} />;
    case "checks": case "checklist": case "included": case "benefits": return <Checks items={items} badges={visual.badges} />;
    case "comparison": case "compare": case "versus": case "vs": return <Comparison items={items} />;
    case "stat": case "stats": case "numbers": case "metrics": case "bar": case "chart": return <Stat items={items} />;
    case "contact": case "links": case "actions": return <Contact items={items} />;
    case "funnel": case "conversion": case "pipeline": return <Funnel items={items} />;
    case "split": case "pros_cons": case "before_after": return <Split items={items} />;
    default: return <Grid items={items} />;
  }
}

// ── Badges ──────────────────────────────────────────────

function Badges({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...spring, ...stagger(i, 0.1) }}
          style={{
            flex: "1", minWidth: "90px", maxWidth: "140px",
            padding: "16px 10px",
            background: item.highlight
              ? "linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent) 80%, black))"
              : "var(--bg)",
            borderRadius: "14px", textAlign: "center",
            border: item.highlight ? "none" : "1px solid var(--border)",
            boxShadow: item.highlight ? "0 4px 20px var(--accent-glow)" : "var(--shadow-sm)",
          }}
        >
          <div style={{
            fontSize: "24px", fontWeight: 600, fontFamily: "var(--font-body)",
            color: item.highlight ? "#fff" : (item.color || "var(--accent)"),
          }}>{item.value}</div>
          <div style={{
            fontSize: "11px", fontWeight: 500, marginTop: "4px",
            color: item.highlight ? "rgba(255,255,255,0.85)" : "var(--text-secondary)",
          }}>{item.label}</div>
          {item.detail && <div style={{
            fontSize: "10px", marginTop: "2px",
            color: item.highlight ? "rgba(255,255,255,0.6)" : "var(--text-tertiary)",
          }}>{item.detail}</div>}
        </motion.div>
      ))}
    </div>
  );
}

// ── Grid ────────────────────────────────────────────────

function Grid({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ...stagger(i) }}
          style={{
            width: "calc(50% - 4px)", padding: "14px 10px",
            background: "var(--bg)", borderRadius: "12px",
            textAlign: "center", border: "1px solid var(--border)",
          }}
        >
          {item.icon && <div style={{ fontSize: "26px", marginBottom: "6px" }}>{item.icon}</div>}
          <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)" }}>{item.label}</div>
          {item.value && <div style={{ fontSize: "11px", color: "var(--text-tertiary)", marginTop: "2px" }}>{item.value}</div>}
        </motion.div>
      ))}
    </div>
  );
}

// ── Timeline ────────────────────────────────────────────

function Timeline({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", paddingLeft: "4px" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ...stagger(i, 0.1) }}
          style={{
            display: "flex", alignItems: "flex-start", gap: "12px",
            paddingBottom: i < items.length - 1 ? "14px" : 0,
            borderLeft: i < items.length - 1 ? "2px solid var(--accent-soft)" : "2px solid transparent",
            paddingLeft: "16px", marginLeft: "12px", position: "relative",
          }}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ ...spring, ...stagger(i, 0.1) }}
            style={{
              position: "absolute", left: "-13px", top: 0,
              width: "24px", height: "24px", borderRadius: "50%",
              background: "var(--accent)", color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "10px", fontWeight: 600,
              boxShadow: "0 2px 8px var(--accent-glow)",
            }}
          >{item.icon || String(i + 1)}</motion.div>
          <div style={{ fontSize: "13px", color: "var(--text)", paddingTop: "2px", lineHeight: 1.5 }}>{item.label}</div>
        </motion.div>
      ))}
    </div>
  );
}

// ── Info ─────────────────────────────────────────────────

function Info({ items, badge }: { items: CardItem[]; badge?: string }) {
  return (
    <div>
      {badge && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
          style={{ display: "inline-block", padding: "4px 10px", marginBottom: "12px", background: "var(--accent-soft)", borderRadius: "6px", fontSize: "11px", fontWeight: 500, color: "var(--accent)" }}>
          {badge}
        </motion.div>
      )}
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, ...stagger(i, 0.06) }}
          style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none" }}>
          <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{item.label}</span>
          <span style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)", fontFamily: "var(--font-mono)" }}>{item.value}</span>
        </motion.div>
      ))}
    </div>
  );
}

// ── Checks ──────────────────────────────────────────────

function Checks({ items, badges }: { items: CardItem[]; badges?: Array<{label: string; value: string; color: string}> }) {
  return (
    <div>
      {badges && badges.length > 0 && (
        <div style={{ display: "flex", gap: "6px", marginBottom: "14px", flexWrap: "wrap" }}>
          {badges.map((b, i) => <motion.div key={i} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ ...spring, ...stagger(i) }}
            style={{ padding: "5px 10px", borderRadius: "8px", background: b.color + "15", fontSize: "11px", fontWeight: 500, color: b.color }}>{b.label}: {b.value}</motion.div>)}
        </div>
      )}
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, ...stagger(i, 0.06) }}
          style={{ display: "flex", alignItems: "center", gap: "10px", padding: "7px 0" }}>
          <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, ...stagger(i, 0.08) }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="8" cy="8" r="7" fill="rgba(5,150,105,0.1)" stroke="#059669" strokeWidth="1.5"/>
              <path d="M5 8l2 2 4-4" stroke="#059669" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </motion.div>
          <span style={{ fontSize: "13px", color: "var(--text)" }}>{item.label}</span>
        </motion.div>
      ))}
    </div>
  );
}

// ── Comparison ──────────────────────────────────────────

function Comparison({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, 1fr)`, gap: "8px" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, x: i === 0 ? -20 : i === items.length - 1 ? 20 : 0, y: 10 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.4, ...stagger(i, 0.12) }}
          style={{
            padding: "14px", borderRadius: "12px",
            background: item.highlight ? "var(--accent-soft)" : "var(--bg)",
            border: `1px solid ${item.highlight ? "var(--accent)" : "var(--border)"}`,
            boxShadow: item.highlight ? "0 2px 12px var(--accent-glow)" : "none",
          }}>
          <div style={{ fontSize: "13px", fontWeight: 600, color: item.color || "var(--text)", marginBottom: "8px" }}>
            {item.icon && <span style={{ marginRight: "4px" }}>{item.icon}</span>}{item.label}
          </div>
          {(item.details as Array<{label?: string}>)?.map((d, j) => <div key={j} style={{ fontSize: "11px", color: "var(--text-secondary)", padding: "2px 0" }}>{typeof d === "string" ? d : d.label}</div>)}
        </motion.div>
      ))}
    </div>
  );
}

// ── Stat ────────────────────────────────────────────────

function Stat({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", gap: "20px", justifyContent: "center", flexWrap: "wrap" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...spring, ...stagger(i, 0.12) }}
          style={{ textAlign: "center", minWidth: "100px" }}>
          <div style={{
            fontSize: "36px", fontWeight: 700, fontFamily: "var(--font-display)",
            color: item.color || "var(--accent)",
            lineHeight: 1,
          }}>{item.value}</div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "6px" }}>{item.label}</div>
          {item.detail && <div style={{ fontSize: "11px", color: "var(--text-tertiary)", marginTop: "2px" }}>{item.detail}</div>}
        </motion.div>
      ))}
    </div>
  );
}

// ── Contact ─────────────────────────────────────────────

function Contact({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ...stagger(i, 0.08) }}
          style={{
            display: "flex", alignItems: "center", gap: "12px",
            padding: "10px 14px", background: "var(--bg)",
            borderRadius: "10px", border: "1px solid var(--border)",
          }}>
          {item.icon && <span style={{ fontSize: "20px", flexShrink: 0 }}>{item.icon}</span>}
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: "11px", color: "var(--text-tertiary)" }}>{item.label}</div>
            <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.value}</div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

// ── Funnel ──────────────────────────────────────────────

function Funnel({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
      {items.map((item, i) => {
        const w = 100 - i * (60 / (items.length));
        return (
          <motion.div key={i}
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: `${w}%`, opacity: 1 }}
            transition={{ duration: 0.4, ...stagger(i, 0.1) }}
            style={{
              padding: "10px 14px", borderRadius: "8px", textAlign: "center",
              background: item.color || `color-mix(in srgb, var(--accent) ${100 - i * 15}%, var(--bg))`,
            }}>
            <div style={{ fontSize: "12px", fontWeight: 500, color: "var(--text)" }}>{item.label}</div>
            {item.detail && <div style={{ fontSize: "10px", color: "var(--text-secondary)" }}>{item.detail}</div>}
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Split ───────────────────────────────────────────────

function Split({ items }: { items: CardItem[] }) {
  if (items.length < 2) return null;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
      {items.slice(0, 2).map((item, i) => (
        <motion.div key={i}
          initial={{ opacity: 0, x: i === 0 ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: i * 0.1 }}
          style={{
            padding: "16px", background: "var(--bg)",
            borderRadius: "12px", border: "1px solid var(--border)",
          }}>
          <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text)", marginBottom: "8px" }}>
            {item.icon && <span style={{ marginRight: "4px" }}>{item.icon}</span>}{item.label}
          </div>
          {(item.details as string[])?.map((d, j) => <div key={j} style={{ fontSize: "11px", color: "var(--text-secondary)", padding: "2px 0" }}>{"- " + d}</div>)}
        </motion.div>
      ))}
    </div>
  );
}
