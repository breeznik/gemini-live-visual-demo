/**
 * useVoiceSession — WebSocket voice session using Gemini Live.
 *
 * TypeScript port of OBI's useGeminiVoiceSession.js.
 * Browser mic (48kHz) → downsample to 16kHz PCM → WebSocket → Gemini Live.
 * BYOK: API keys passed via query params.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { CallPhase, VoiceMessage, VisualCard, VoiceSession, ContactMessage } from "../types";

const OUTPUT_SAMPLE_RATE = 24000;
const DOWNSAMPLE_RATIO = 3;
const BUFFER_SIZE = 1600;

const DOWNSAMPLER_WORKLET = `
class DownsampleProcessor extends AudioWorkletProcessor {
  constructor() { super(); this.buffer = new Int16Array(${BUFFER_SIZE}); this.offset = 0; }
  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;
    for (let i = 0; i < input.length; i += ${DOWNSAMPLE_RATIO}) {
      if (this.offset >= ${BUFFER_SIZE}) {
        this.port.postMessage(this.buffer.buffer.slice(0), []);
        this.buffer = new Int16Array(${BUFFER_SIZE});
        this.offset = 0;
      }
      this.buffer[this.offset++] = Math.max(-32768, Math.min(32767, Math.round(input[i] * 32768)));
    }
    return true;
  }
}
registerProcessor('downsample-processor', DownsampleProcessor);
`;

interface Options {
  geminiKey: string;
  openrouterKey: string;
  voice?: string;
  consultantId?: string;
}

interface Return {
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

export function useVoiceSession({ geminiKey, openrouterKey, voice = "Kore", consultantId }: Options): Return {
  const [callPhase, setCallPhase] = useState<CallPhase>("idle");
  const [audioLevel, setAudioLevel] = useState(0);
  const [voiceMessages, setVoiceMessages] = useState<VoiceMessage[]>([]);
  const [streamingText, setStreamingText] = useState("");
  const [activeVisual, setActiveVisual] = useState<VisualCard | null>(null);
  const [lastError, setLastError] = useState("");
  const [contactMessage, setContactMessage] = useState<ContactMessage | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const playbackGainRef = useRef<GainNode | null>(null);
  const playbackSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const playbackQueueRef = useRef<{ endTime?: number }>({});
  const isPlayingRef = useRef(false);
  const activeRef = useRef(false);
  const connectingRef = useRef(false);
  const outputTranscriptRef = useRef("");
  const outputTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speakingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startLevelMonitor = useCallback(() => {
    if (!analyserRef.current) return;
    const analyser = analyserRef.current;
    const data = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (!activeRef.current) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) { const v = (data[i] - 128) / 128; sum += v * v; }
      setAudioLevel(Math.min(1, Math.sqrt(sum / data.length) * 3));
      animFrameRef.current = requestAnimationFrame(tick);
    };
    tick();
  }, []);

  const clearPlayback = useCallback(() => {
    for (const src of playbackSourcesRef.current) { try { src.stop(); } catch {} }
    playbackSourcesRef.current = [];
    isPlayingRef.current = false;
    playbackQueueRef.current = {};
    if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
  }, []);

  // Exact OBI production pattern -- do not modify without testing
  const playAudioChunk = useCallback((pcmData: Uint8Array) => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;

    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    if (!playbackGainRef.current) {
      playbackGainRef.current = ctx.createGain();
      playbackGainRef.current.connect(ctx.destination);
    }

    const int16 = new Int16Array(pcmData.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) float32[i] = int16[i] / 32768;

    const buffer = ctx.createBuffer(1, float32.length, OUTPUT_SAMPLE_RATE);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(playbackGainRef.current);

    const now = ctx.currentTime;
    const queueEnd = playbackQueueRef.current.endTime || 0;
    const startTime = Math.max(now, queueEnd);

    source.start(startTime);
    playbackQueueRef.current.endTime = startTime + buffer.duration;
    isPlayingRef.current = true;

    playbackSourcesRef.current.push(source);
    source.onended = () => {
      playbackSourcesRef.current = playbackSourcesRef.current.filter(s => s !== source);
    };

    if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
    speakingTimeoutRef.current = setTimeout(() => {
      isPlayingRef.current = false;
      if (activeRef.current) setCallPhase("listening");
    }, 3000);
  }, []);

  const startCall = useCallback(async () => {
    if (activeRef.current || connectingRef.current) return;
    connectingRef.current = true;
    setLastError("");
    setCallPhase("connecting");
    setVoiceMessages([]);
    setActiveVisual(null);
    setContactMessage(null);
    setStreamingText("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 48000, channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      streamRef.current = stream;
      const ctx = new AudioContext({ sampleRate: 48000 });
      audioCtxRef.current = ctx;
      const analyser = ctx.createAnalyser(); analyser.fftSize = 256; analyserRef.current = analyser;
      const source = ctx.createMediaStreamSource(stream); source.connect(analyser); sourceNodeRef.current = source;
      const blob = new Blob([DOWNSAMPLER_WORKLET], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      const worklet = new AudioWorkletNode(ctx, "downsample-processor");
      source.connect(worklet); workletNodeRef.current = worklet;

      const wsProto = window.location.protocol === "https:" ? "wss" : "ws";
      const wsParams = new URLSearchParams({ voice });
      if (consultantId) wsParams.set("consultant_id", consultantId);
      const ws = new WebSocket(`${wsProto}://${window.location.host}/api/voice/live?${wsParams}`);
      ws.binaryType = "arraybuffer";
      wsRef.current = ws;

      ws.onopen = () => {
        // Send keys in first message (not in URL)
        ws.send(JSON.stringify({ type: "auth", gemini_key: geminiKey, openrouter_key: openrouterKey }));
        activeRef.current = true;
        connectingRef.current = false;
        setCallPhase("listening");
        startLevelMonitor();
      };

      ws.onmessage = (event) => {
        if (!activeRef.current) return;
        if (event.data instanceof ArrayBuffer) {
          if (event.data.byteLength > 0) { setCallPhase("speaking"); playAudioChunk(new Uint8Array(event.data)); }
          return;
        }
        try {
          const data = JSON.parse(event.data);
          const type = data.type;

          if (type === "input_transcript") {
            if (isPlayingRef.current) clearPlayback();
            outputTranscriptRef.current = "";
            setStreamingText("");
            setCallPhase("thinking");
            if (data.text?.trim()) {
              setVoiceMessages(prev => [...prev, { role: "user" as const, text: data.text.trim() }].slice(-20));
            }
          } else if (type === "output_transcript") {
            outputTranscriptRef.current += data.text || "";
            setStreamingText(outputTranscriptRef.current);
            // Don't clear on timer -- let turn_complete handle finalization
          } else if (type === "turn_complete") {
            if (outputTranscriptRef.current.trim()) {
              if (outputTimerRef.current) clearTimeout(outputTimerRef.current);
              setVoiceMessages(prev => [...prev, { role: "agent" as const, text: outputTranscriptRef.current.trim() }].slice(-20));
              outputTranscriptRef.current = "";
              setStreamingText("");
            }
            const waitDrain = () => {
              if (playbackSourcesRef.current.length > 0) setTimeout(waitDrain, 200);
              else { isPlayingRef.current = false; playbackQueueRef.current = {}; if (activeRef.current) setCallPhase("listening"); }
            };
            setTimeout(waitDrain, 300);
          } else if (type === "interrupted") {
            clearPlayback();
            setCallPhase("listening");
          } else if (type === "dynamic_visual") {
            setActiveVisual(data.data);
          } else if (type === "contact_message") {
            setContactMessage({ message: data.message || "", context: data.context || "general" });
          } else if (type === "end_call") {
            setTimeout(() => { clearPlayback(); endCall(); }, 1000);
          } else if (type === "error") {
            setLastError(data.message || "Voice error");
            setCallPhase("error");
          }
        } catch (e) { console.warn("[Voice] Event parse error:", e); }
      };

      ws.onerror = (e) => { console.error("[Voice] WebSocket error:", e); setLastError("Connection failed. Check your network and try again."); setCallPhase("error"); };
      ws.onclose = () => { activeRef.current = false; connectingRef.current = false; setCallPhase("idle"); };
      worklet.port.onmessage = (event) => { if (ws.readyState === WebSocket.OPEN && activeRef.current) ws.send(event.data); };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[Voice] startCall failed:", msg, err);
      setLastError(msg || "Failed to start voice session");
      setCallPhase("error");
      connectingRef.current = false;
    }
  }, [geminiKey, openrouterKey, voice, consultantId, startLevelMonitor, playAudioChunk, clearPlayback]);

  const endCall = useCallback(() => {
    activeRef.current = false;
    clearPlayback();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      try { wsRef.current.send(JSON.stringify({ type: "end_call" })); } catch {}
      wsRef.current.close();
    }
    wsRef.current = null;
    streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null;
    workletNodeRef.current?.disconnect(); workletNodeRef.current = null;
    sourceNodeRef.current?.disconnect(); sourceNodeRef.current = null;
    audioCtxRef.current?.close().catch(() => {}); audioCtxRef.current = null;
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setCallPhase("idle");
    setAudioLevel(0);
    playbackGainRef.current = null;
    connectingRef.current = false;
  }, [clearPlayback]);

  useEffect(() => { return () => { if (activeRef.current) endCall(); }; }, [endCall]);

  const dismissContact = useCallback(() => setContactMessage(null), []);

  return { callPhase, audioLevel, voiceMessages, streamingText, activeVisual, contactMessage, lastError, startCall, endCall, dismissContact } satisfies VoiceSession;
}
