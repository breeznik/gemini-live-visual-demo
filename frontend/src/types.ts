export type CallPhase =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface VoiceMessage {
  role: "user" | "agent";
  text: string;
}

export interface ContactMessage {
  message: string;
  context: string;
}

export interface VoiceSession {
  callPhase: CallPhase;
  audioLevel: number;
  voiceMessages: VoiceMessage[];
  streamingText: string;
  activeVisual: VisualCard | null;
  contactMessage: ContactMessage | null;
  lastError: string;
  startCall: () => Promise<void>;
  endCall: () => void;
  dismissContact: () => void;
}

export interface CardItem {
  label?: string;
  value?: string;
  detail?: string;
  icon?: string;
  color?: string;
  highlight?: boolean;
  details?: Array<{ label: string } | string>;
  [key: string]: unknown;
}

export interface VisualCard {
  layout: string;
  title: string;
  subtitle?: string;
  items: CardItem[];
  footer?: string;
  badge?: string;
  badges?: Array<{ label: string; value: string; color: string }>;
}
