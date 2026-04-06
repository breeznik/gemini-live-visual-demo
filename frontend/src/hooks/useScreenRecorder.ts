/**
 * useScreenRecorder — client-side screen + audio recording.
 * Zero backend. MediaRecorder API → WebM download.
 */

import { useState, useRef, useCallback } from "react";

interface Return {
  isRecording: boolean;
  duration: number;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
}



export function useScreenRecorder(): Return {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startRecording = useCallback(async () => {
    try {
      // Capture tab with audio -- preferCurrentTab hints Chrome to pre-select this tab
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { displaySurface: "browser" } as MediaTrackConstraints,
        audio: true,
        preferCurrentTab: true,
        selfBrowserSurface: "include",
        systemAudio: "include",
      } as DisplayMediaStreamOptions);

      // Try to also capture mic audio and mix it
      let combinedStream = displayStream;
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = new AudioContext();
        const dest = ctx.createMediaStreamDestination();

        // Mix display audio + mic
        const displayAudioTracks = displayStream.getAudioTracks();
        if (displayAudioTracks.length > 0) {
          const displaySource = ctx.createMediaStreamSource(new MediaStream(displayAudioTracks));
          displaySource.connect(dest);
        }

        const micSource = ctx.createMediaStreamSource(micStream);
        micSource.connect(dest);

        // Combine video tracks + mixed audio
        combinedStream = new MediaStream([
          ...displayStream.getVideoTracks(),
          ...dest.stream.getAudioTracks(),
        ]);

        // Clean up mic when recording stops
        displayStream.addEventListener("inactive", () => {
          micStream.getTracks().forEach(t => t.stop());
          ctx.close();
        });
      } catch {
        // Mic not available, just use display audio
      }

      streamRef.current = combinedStream;
      chunksRef.current = [];

      // Prefer MP4, fallback to WebM
      const mimeType = MediaRecorder.isTypeSupported("video/mp4;codecs=avc1,mp4a.40.2")
        ? "video/mp4;codecs=avc1,mp4a.40.2"
        : MediaRecorder.isTypeSupported("video/mp4")
          ? "video/mp4"
          : "video/webm;codecs=vp9,opus";
      const isMP4 = mimeType.startsWith("video/mp4");

      const recorder = new MediaRecorder(combinedStream, { mimeType });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `velo-demo-${new Date().toISOString().slice(0, 16).replace(/[:.]/g, "-")}.${isMP4 ? "mp4" : "webm"}`;
        a.click();
        URL.revokeObjectURL(url);
        chunksRef.current = [];
      };

      // Stop if user ends screen share
      combinedStream.getVideoTracks()[0]?.addEventListener("ended", () => {
        stopRecording();
      });

      recorder.start(1000); // Collect chunks every second
      recorderRef.current = recorder;
      setIsRecording(true);
      setDuration(0);

      timerRef.current = setInterval(() => {
        setDuration(d => d + 1);
      }, 1000);

    } catch (err) {
      console.warn("Screen recording failed:", err);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    recorderRef.current = null;

    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    setIsRecording(false);
    setDuration(0);
  }, []);

  return { isRecording, duration, startRecording, stopRecording };
}
