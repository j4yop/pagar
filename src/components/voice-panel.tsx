"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Finding } from "@/lib/engine/types";
import { compactFindings, VOICE_LANGUAGES, type VoiceFinding, type VoiceMeta } from "@/lib/voice";
import { Spinner } from "./ui";

interface VoiceCitation {
  id: string;
  title: string;
}

interface VoiceResponse {
  ok?: boolean;
  code?: string;
  message?: string;
  transcript?: string;
  answer?: string;
  citations?: VoiceCitation[];
  refusal?: boolean;
  answerSource?: string;
  guardReason?: string;
  audioBase64?: string;
  mimeType?: string;
  ttsError?: string;
  voiceConfigured?: boolean;
  note?: string;
}

const QUICK_QUESTIONS = [
  "What is the biggest issue in this report?",
  "What should I ask HR?",
  "Explain the 50% wage rule",
  "Is my PF deduction correct?",
];

export function VoicePanel({
  kind,
  findings,
  meta,
  onClose,
}: {
  kind: "payslip" | "offer";
  findings: Finding[];
  meta: VoiceMeta;
  onClose: () => void;
}) {
  const compact: VoiceFinding[] = useMemo(() => compactFindings(findings), [findings]);
  const context = useMemo(() => ({ kind, meta, findings: compact }), [kind, meta, compact]);
  const [language, setLanguage] = useState("en-IN");
  const [question, setQuestion] = useState("");
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<VoiceCitation[]>([]);
  const [refusal, setRefusal] = useState(false);
  const [answerSource, setAnswerSource] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioSrc, setAudioSrc] = useState("");
  const [voiceConfigured, setVoiceConfigured] = useState<boolean | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!audioSrc) return;
    const audio = audioRef.current;
    if (audio) void audio.play().catch(() => undefined);
  }, [audioSrc]);

  const applyResponse = (data: VoiceResponse) => {
    if (data.voiceConfigured !== undefined) setVoiceConfigured(data.voiceConfigured);
    setTranscript(data.transcript ?? "");
    setAnswer(data.answer ?? "");
    setCitations(Array.isArray(data.citations) ? data.citations : []);
    setRefusal(data.refusal === true);
    setAnswerSource(data.answerSource ?? "");
    setNote(data.note ?? (data.guardReason ? `Model wording was replaced by the deterministic readout (${data.guardReason}).` : ""));
    if (data.audioBase64) {
      setAudioSrc(`data:${data.mimeType ?? "audio/wav"};base64,${data.audioBase64}`);
    } else {
      setAudioSrc("");
      if (data.ttsError) setNote((current) => `${current} Speech could not be generated (${data.ttsError}); the text answer is complete.`.trim());
    }
  };

  const askTyped = async (override?: string) => {
    const value = (override ?? question).trim();
    if (!value || loading) return;
    setLoading(true);
    setError("");
    setAnswer("");
    setCitations([]);
    setAudioSrc("");
    setNote("");
    try {
      const response = await fetch("/api/voice/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, language, context }),
      });
      const data = (await response.json()) as VoiceResponse;
      if (!response.ok) {
        setError(data.message ?? "The question could not be answered.");
        return;
      }
      applyResponse(data);
    } catch {
      setError("The question could not be answered. Check the connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const askAudio = async (blob: Blob) => {
    setLoading(true);
    setError("");
    setAnswer("");
    setCitations([]);
    setAudioSrc("");
    setNote("");
    try {
      const form = new FormData();
      form.append("audio", blob, blob.type.includes("wav") ? "question.wav" : "question.webm");
      form.append("language", language);
      form.append("context", JSON.stringify(context));
      const response = await fetch("/api/voice/ask", { method: "POST", body: form });
      const data = (await response.json()) as VoiceResponse;
      if (!response.ok) {
        setError(data.message ?? "The voice question could not be answered.");
        if (data.code === "VOICE_NOT_CONFIGURED") setVoiceConfigured(false);
        return;
      }
      applyResponse(data);
    } catch {
      setError("The voice question could not be answered. Type it instead.");
    } finally {
      setLoading(false);
    }
  };

  const stopRecording = () => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  };

  const startRecording = async () => {
    if (recording || loading) return;
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size > 1000) void askAudio(blob);
        else setError("That clip was too short. Tap, speak, then tap stop.");
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      stopTimerRef.current = setTimeout(() => stopRecording(), 30_000);
    } catch {
      setError("Microphone access was blocked. Type the question instead, or allow the mic in your browser.");
      setRecording(false);
    }
  };

  const quick = QUICK_QUESTIONS.filter((item) => {
    if (/50% wage rule/i.test(item)) return findings.some((finding) => finding.id === "wage50");
    if (/PF deduction/i.test(item)) return findings.some((finding) => /pf/i.test(finding.id));
    return true;
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:justify-end sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Pagar about this report"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-paper shadow-2xl sm:max-h-[90dvh] sm:max-w-md sm:rounded-2xl">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur">
          <div>
            <p className="smallcaps text-[0.6rem] text-accent-deep">F9 · Grounded voice</p>
            <h2 className="display mt-0.5 text-xl">Ask this report</h2>
            <p className="mt-0.5 text-[0.72rem] text-muted">Answers cite finding IDs. No new numbers.</p>
          </div>
          <button type="button" className="btn btn-ghost h-8 w-8 p-0 text-xl" aria-label="Close voice panel" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="space-y-3 p-4">
          <label className="block" htmlFor="voice-language">
            <span className="mb-1 block text-xs font-semibold text-muted">Answer language</span>
            <select id="voice-language" className="field text-sm" value={language} onChange={(event) => setLanguage(event.target.value)}>
              {VOICE_LANGUAGES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap gap-1.5">
            {quick.map((item) => (
              <button
                key={item}
                type="button"
                className="chip chip-muted text-left hover:border-ink"
                onClick={() => {
                  setQuestion(item);
                  void askTyped(item);
                }}
                disabled={loading}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-white/60 p-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-lg transition-colors ${recording ? "animate-pulse border-danger bg-danger text-white" : "border-ink bg-ink text-paper hover:bg-accent-deep"}`}
                onClick={() => (recording ? stopRecording() : void startRecording())}
                disabled={loading}
                aria-label={recording ? "Stop recording" : "Record a voice question"}
              >
                {recording ? "■" : "●"}
              </button>
              <div className="min-w-0 text-xs leading-5 text-muted">
                <p className="font-semibold text-ink">{recording ? "Recording — tap to stop" : "Ask with your voice"}</p>
                <p>{recording ? "Up to 30 seconds. Speak naturally." : "Tap, speak, tap stop. Mic permission is requested once."}</p>
              </div>
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                className="field text-sm"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void askTyped();
                }}
                placeholder="Or type: why is my PF so high?"
                maxLength={500}
                aria-label="Type a question about this report"
              />
              <button type="button" className="btn btn-primary shrink-0 text-sm" onClick={() => void askTyped()} disabled={loading || !question.trim()}>
                {loading ? <Spinner className="h-4 w-4" /> : "Ask"}
              </button>
            </div>
          </div>

          {recording ? (
            <p className="text-center text-xs font-semibold text-danger" role="status">
              Listening…
            </p>
          ) : null}

          {error ? (
            <div role="alert" className="rounded-lg border border-[#e6b8ad] bg-danger-wash p-3 text-xs leading-5 text-[#7d241a]">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="rounded-lg border border-line bg-paper-deep/40 p-3 text-xs text-muted" role="status">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <Spinner className="h-3.5 w-3.5" /> Checking this audit only…
              </span>
            </div>
          ) : null}

          {transcript ? (
            <div className="rounded-lg border border-line bg-paper-deep/40 px-3 py-2 text-xs leading-5 text-muted">
              <span className="smallcaps text-[0.6rem]">You asked</span>
              <p className="mt-0.5 text-[0.82rem] text-ink">{transcript}</p>
            </div>
          ) : null}

          {answer ? (
            <div className={`rounded-xl border p-3.5 ${refusal ? "border-[#e2c894] bg-amber-wash" : "border-[#b9cfbc] bg-good-wash"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`chip ${refusal ? "chip-likely" : "chip-ok"}`}>{refusal ? "Out of scope" : "Grounded answer"}</span>
                {answerSource ? (
                  <span className="text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-muted">
                    {answerSource === "llm+guard" ? "105B + numeric guard" : "deterministic + guard"}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-[0.9rem] font-medium leading-6 text-ink">{answer}</p>
              {citations.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {citations.map((citation) => (
                    <span key={citation.id} className="chip chip-muted" title={citation.title}>
                      {citation.id}
                    </span>
                  ))}
                </div>
              ) : null}
              {audioSrc ? (
                <audio ref={audioRef} className="mt-2 w-full" controls src={audioSrc}>
                  <track kind="captions" />
                </audio>
              ) : null}
            </div>
          ) : null}

          {note ? <p className="text-[0.68rem] leading-4 text-muted">{note}</p> : null}
          {voiceConfigured === false ? (
            <p className="text-[0.68rem] leading-4 text-muted">
              This deployment has no Sarvam key, so the microphone and spoken answer are unavailable. Typed answers still run
              through the deterministic grounding guard.
            </p>
          ) : null}

          <p className="border-t border-line/70 pt-2 text-[0.65rem] leading-4 text-muted">
            Pagar answers only from this audit. It will refuse tax filing, investment, legal-action and other documents. Not
            legal or tax advice.
          </p>
        </div>
      </div>
    </div>
  );
}
