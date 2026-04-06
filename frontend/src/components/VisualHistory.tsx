/**
 * VisualHistory -- stores past cards, renders dots for navigation.
 */

import { motion } from "framer-motion";
import type { VisualCard } from "../types";

interface Props {
  cards: VisualCard[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function VisualDots({ cards, activeIndex, onSelect }: Props) {
  if (cards.length <= 1) return null;

  return (
    <div style={{
      display: "flex", gap: "8px", justifyContent: "center", alignItems: "center",
      padding: "10px 16px", marginTop: "8px",
    }}>
      {cards.map((_, i) => (
        <motion.button
          key={i}
          onClick={() => onSelect(i)}
          animate={{
            width: i === activeIndex ? 20 : 6,
            background: i === activeIndex ? "var(--accent)" : "var(--border-active)",
          }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
          style={{
            height: 6, borderRadius: 3,
            border: "none", cursor: "pointer",
            padding: 0,
          }}
        />
      ))}
    </div>
  );
}
