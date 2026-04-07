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

const BRAND_ICONS: Record<string, { d: string; color: string }> = {
  github: { d: "M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z", color: "#333" },
  linkedin: { d: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z", color: "#0077b5" },
  instagram: { d: "M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z", color: "#e1306c" },
  x: { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z", color: "#000" },
  twitter: { d: "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z", color: "#000" },
  email: { d: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6", color: "#6366f1" },
  mail: { d: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6", color: "#6366f1" },
  phone: { d: "M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z", color: "#16a34a" },
  website: { d: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z", color: "#2563eb" },
};

const BRAND_DISPLAY: Record<string, string> = {
  github: "GitHub", linkedin: "LinkedIn", instagram: "Instagram",
  x: "X", twitter: "X", email: "Email", mail: "Email",
  phone: "Phone", website: "Website",
};

function getBrandKey(text: string): string | null {
  const key = text.toLowerCase().replace(/[^a-z]/g, "");
  return BRAND_ICONS[key] ? key : null;
}

function BrandIcon({ brandKey }: { brandKey: string }) {
  const brand = BRAND_ICONS[brandKey];
  const isStroke = brandKey === "email" || brandKey === "mail" || brandKey === "phone";
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill={isStroke ? "none" : brand.color} stroke={isStroke ? brand.color : "none"} strokeWidth={isStroke ? "1.5" : "0"} strokeLinecap="round">
      <path d={brand.d} />
    </svg>
  );
}

function Contact({ items }: { items: CardItem[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      {items.map((item, i) => {
        // Check label, icon, and value for brand matches
        const brandKey = getBrandKey(item.label || "") || getBrandKey(item.icon || "") || getBrandKey(item.value || "");
        const displayLabel = brandKey ? (BRAND_DISPLAY[brandKey] || item.label) : item.label;

        return (
          <motion.div key={i}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ...stagger(i, 0.08) }}
            style={{
              display: "flex", alignItems: "center", gap: "12px",
              padding: "10px 14px", background: "var(--bg)",
              borderRadius: "10px", border: "1px solid var(--border)",
            }}>
            <div style={{ flexShrink: 0, width: "20px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {brandKey ? <BrandIcon brandKey={brandKey} /> : item.icon ? <span style={{ fontSize: "20px" }}>{item.icon}</span> : null}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "11px", color: "var(--text-tertiary)" }}>{displayLabel}</div>
              <div style={{ fontSize: "13px", fontWeight: 500, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.value}</div>
            </div>
          </motion.div>
        );
      })}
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
