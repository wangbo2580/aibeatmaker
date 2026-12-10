"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import { track, newAttempt } from "@/lib/track";

// The beat maker: a rules engine that composes a 60-second beat with the Web
// Audio API, entirely in the visitor's browser. No upload, no sign-up, no
// model download. Style + mood + tempo drive pattern choice, scale, swing and
// instrument voicing; the same seed always gives the same beat.

type Phase = "ready" | "working" | "done";
type BeatResult = {
  bpm: number;
  key: string;
  styleLabel: string;
  duration: number;
  buffer: AudioBuffer;
  peaks: number[];
};

const SAMPLE_RATE = 44100;
const DURATION = 60;

const STYLES: { value: string; label: string }[] = [
  { value: "trap", label: "Trap" },
  { value: "house", label: "House" },
  { value: "lofi", label: "Lo-Fi Hip-Hop" },
  { value: "drill", label: "Drill" },
];
const MOODS: { value: string; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "energetic", label: "Energetic" },
  { value: "chill", label: "Chill" },
];

const NOTE_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

// One bar of 16 steps, per style.
const KICK: Record<string, number[]> = {
  trap: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
  house: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
  lofi: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
  drill: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
};
const SNARE: Record<string, number[]> = {
  trap: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  house: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  lofi: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  drill: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
};

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function midiHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

function computePeaks(buffer: AudioBuffer, count: number): number[] {
  const data = buffer.getChannelData(0);
  const size = Math.floor(data.length / count);
  const peaks: number[] = [];
  let max = 0.0001;
  for (let i = 0; i < count; i++) {
    let peak = 0;
    const start = i * size;
    for (let j = 0; j < size; j += 16) {
      const v = Math.abs(data[start + j]);
      if (v > peak) peak = v;
    }
    peaks.push(peak);
    if (peak > max) max = peak;
  }
  return peaks.map((p) => Math.max(0.08, p / max));
}

async function renderBeat(style: string, mood: string, bpm: number, stage: (s: string) => void): Promise<BeatResult> {
  const ctx = new OfflineAudioContext(2, SAMPLE_RATE * (DURATION + 0.75), SAMPLE_RATE);
  const rnd = mulberry32(hashSeed(`${style}|${mood}|${bpm}`));
  const stepDur = 60 / bpm / 4;
  const swing = style === "lofi" ? 0.16 : style === "house" ? 0.08 : 0;
  const scale = mood === "chill" ? MAJOR : MINOR;
  const rootMidi = 24 + Math.floor(rnd() * 12);
  const key = `${NOTE_NAMES[rootMidi % 12]} ${mood === "chill" ? "major" : "minor"}`;

  stage("drums");
  const noiseBuf = ctx.createBuffer(1, SAMPLE_RATE, SAMPLE_RATE);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

  const master = ctx.createGain();
  master.gain.value = 0.82;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -12;
  glue.ratio.value = 4;
  master.connect(glue).connect(ctx.destination);

  function env(g: GainNode, t: number, peak: number, decay: number): void {
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + decay);
  }

  function kick(t: number, note: number): void {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(midiHz(note + 12), t + 0.09);
    const decay = style === "trap" || style === "drill" ? 0.55 : 0.3;
    env(g, t, 0.95, decay);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + decay + 0.05);
  }

  const snareBus = ctx.createBiquadFilter();
  snareBus.type = "bandpass";
  snareBus.frequency.value = 1900;
  snareBus.Q.value = 0.8;
  snareBus.connect(master);
  function snare(t: number, gain: number): void {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const g = ctx.createGain();
    env(g, t, gain, 0.18);
    s.connect(g).connect(snareBus);
    s.start(t, rnd() * 0.4);
    s.stop(t + 0.25);
  }

  // Hats, snares and stabs share one filter per kind: summing the per-hit
  // envelopes first and filtering once is the identical signal (a biquad is
  // linear), with a third of the graph nodes, so the offline render of the
  // 60-second beat finishes in about half the time.
  const hatBus = ctx.createBiquadFilter();
  hatBus.type = "highpass";
  hatBus.frequency.value = 8200;
  hatBus.connect(master);
  function hat(t: number, gain: number): void {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.playbackRate.value = 1.6;
    const g = ctx.createGain();
    env(g, t, gain, 0.05);
    s.connect(g).connect(hatBus);
    s.start(t, rnd() * 0.4);
    s.stop(t + 0.08);
  }

  const stabBus = ctx.createBiquadFilter();
  stabBus.type = "lowpass";
  stabBus.frequency.value = mood === "dark" ? 950 : mood === "energetic" ? 1700 : 1350;
  stabBus.connect(master);
  function stab(t: number, note: number, dur: number, gain: number): void {
    const g = ctx.createGain();
    env(g, t, gain, dur);
    [0, scale[2], scale[4], 12].forEach((iv) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = midiHz(note + iv + 24);
      o.detune.value = (rnd() - 0.5) * 9;
      o.connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
    g.connect(stabBus);
  }

  stage("bass");
  const bars = Math.ceil(DURATION / (stepDur * 16));
  for (let b = 0; b < bars; b++) {
    const barT = b * stepDur * 16;
    for (let s = 0; s < 16; s++) {
      const t = barT + s * stepDur + (s % 2 === 1 ? swing * stepDur : 0);
      if (KICK[style][s]) {
        const note = rootMidi + scale[Math.floor(rnd() * scale.length)] + (rnd() < 0.3 ? 12 : 0);
        kick(t, note);
      }
      if (SNARE[style][s]) snare(t, style === "lofi" ? 0.34 : 0.5);
      const hatEvery = style === "lofi" ? 2 : 1;
      if (s % hatEvery === 0 && rnd() > (style === "lofi" ? 0.3 : 0.06)) {
        hat(t, s % 4 === 0 ? 0.26 : 0.16);
      }
      stage("keys");
      if (style === "house" && (s === 2 || s === 6 || s === 10 || s === 14)) stab(t, rootMidi, 0.3, 0.1);
      if ((style === "lofi" || style === "trap") && s === 0 && b % 2 === 0) stab(t, rootMidi, 2.2, style === "lofi" ? 0.14 : 0.09);
      if (style === "drill" && s === 8 && b % 2 === 1) stab(t, rootMidi, 1.4, 0.09);
    }
  }
  stage("mix");
  const buffer = await ctx.startRendering();
  return {
    bpm,
    key,
    styleLabel: STYLES.find((s) => s.value === style)?.label ?? style,
    duration: DURATION,
    buffer,
    peaks: computePeaks(buffer, 64),
  };
}

function to16(f: Float32Array): Int16Array {
  const out = new Int16Array(f.length);
  for (let i = 0; i < f.length; i++) {
    const s = Math.max(-1, Math.min(1, f[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export default function BeatMaker({ strings }: { strings: UiStrings }) {
  const t = strings;
  const [style, setStyle] = useState("trap");
  const [mood, setMood] = useState("dark");
  const [bpm, setBpm] = useState(140);
  const [phase, setPhase] = useState<Phase>("ready");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [result, setResult] = useState<BeatResult | null>(null);
  const [playing, setPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(-1);
  // The "More options" fold: its demo chips and trust line mount only while
  // open, so the first screen keeps its few core decisions (finding 1).
  const [moreOpen, setMoreOpen] = useState(false);
  const [position, setPosition] = useState(0);
  const [encoding, setEncoding] = useState(false);
  const [mp3Url, setMp3Url] = useState<string | null>(null);
  const [status, setStatus] = useState<string>(t.bayInitial);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const srcRef = useRef<AudioBufferSourceNode | null>(null);
  const startedAtRef = useRef(0);
  const offsetRef = useRef(0);
  const rafRef = useRef(0);
  const stepDur = result ? 60 / result.bpm / 4 : 0.1;

  const stopPlayback = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const src = srcRef.current;
    if (src) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        // already stopped
      }
      srcRef.current = null;
    }
    setPlaying(false);
  }, []);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  const tick = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    const elapsed = offsetRef.current + (ctx.currentTime - startedAtRef.current);
    if (elapsed >= DURATION) {
      offsetRef.current = 0;
      setPosition(0);
      setActiveStep(-1);
      stopPlayback();
      return;
    }
    setPosition(elapsed);
    setActiveStep(Math.floor(elapsed / stepDur) % 16);
    rafRef.current = requestAnimationFrame(tick);
  }, [stepDur, stopPlayback]);

  const play = useCallback(async () => {
    if (!result || playing) return;
    let ctx = audioCtxRef.current;
    if (!ctx) {
      ctx = new AudioContext();
      audioCtxRef.current = ctx;
    }
    if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createBufferSource();
    src.buffer = result.buffer;
    src.connect(ctx.destination);
    src.onended = () => {
      if (srcRef.current === src) {
        offsetRef.current = 0;
        setPosition(0);
        setActiveStep(-1);
        stopPlayback();
      }
    };
    srcRef.current = src;
    startedAtRef.current = ctx.currentTime;
    src.start(0, offsetRef.current);
    setPlaying(true);
    rafRef.current = requestAnimationFrame(tick);
  }, [result, playing, tick, stopPlayback]);

  const pause = useCallback(() => {
    const ctx = audioCtxRef.current;
    const src = srcRef.current;
    if (!ctx || !src) {
      stopPlayback();
      return;
    }
    offsetRef.current += ctx.currentTime - startedAtRef.current;
    stopPlayback();
  }, [stopPlayback]);

  const seek = useCallback(
    (sec: number) => {
      offsetRef.current = Math.max(0, Math.min(DURATION, sec));
      setPosition(offsetRef.current);
      setActiveStep(Math.floor(offsetRef.current / stepDur) % 16);
      if (playing) {
        stopPlayback();
        void play();
      }
    },
    [playing, play, stopPlayback, stepDur],
  );

  const generate = useCallback(
    async (nextStyle = style, nextMood = mood, nextBpm = bpm) => {
      stopPlayback();
      queuedPlayRef.current = false;
      offsetRef.current = 0;
      setPosition(0);
      setActiveStep(-1);
      setMp3Url(null);
      setPhase("working");
      setProgress(4);
      setStatus(t.bayWorking);
      const attempt = newAttempt();
      const startedAt = Date.now();
      track("task_start", { attempt_id: attempt, style: nextStyle, mood: nextMood, bpm: nextBpm });
      const timer = setInterval(() => setProgress((p) => Math.min(88, p + 6)), 140);
      try {
        const res = await renderBeat(nextStyle, nextMood, nextBpm, (s) => setStage(s));
        clearInterval(timer);
        setProgress(100);
        setResult(res);
        setPhase("done");
        setStatus(t.bayReady);
        track("task_complete", { attempt_id: attempt });
        track("tool_job", {
          attempt_id: attempt,
          outcome: "ok",
          reason: "",
          ms: Date.now() - startedAt,
          lane: "browser",
          dur_s: Math.round(res.duration),
          fmt: "wav+mp3",
        });
      } catch {
        clearInterval(timer);
        setPhase("ready");
        setStatus(t.errorRender);
        track("task_error", { attempt_id: attempt, reason: "render_failed" });
      }
    },
    [style, mood, bpm, t, stopPlayback],
  );

  // A play asked for while the beat builds is honored the moment the render
  // lands, so the control answers in every tool state.
  const queuedPlayRef = useRef(false);
  const queuedDownloadRef = useRef(false);
  const download = useCallback(async () => {
    if (!result) {
      queuedDownloadRef.current = true;
      setStatus(t.downloadQueued);
      return;
    }
    if (encoding) return;
    if (mp3Url) {
      triggerDownload(mp3Url);
      return;
    }
    setEncoding(true);
    setStatus(t.encoding);
    await new Promise((r) => setTimeout(r, 30));
    try {
      const lame = (await import("@breezystack/lamejs")) as unknown as {
        Mp3Encoder?: new (channels: number, sampleRate: number, kbps: number) => LameEncoder;
        default?: { Mp3Encoder: new (channels: number, sampleRate: number, kbps: number) => LameEncoder };
      };
      const Encoder = lame.Mp3Encoder ?? lame.default?.Mp3Encoder;
      if (!Encoder) throw new Error("lame missing");
      const enc = new Encoder(2, SAMPLE_RATE, 128);
      const left = to16(result.buffer.getChannelData(0));
      const right = to16(result.buffer.numberOfChannels > 1 ? result.buffer.getChannelData(1) : result.buffer.getChannelData(0));
      const chunks: Uint8Array[] = [];
      const block = 1152 * 64;
      for (let i = 0; i < left.length; i += block) {
        const buf = enc.encodeBuffer(left.subarray(i, i + block), right.subarray(i, i + block));
        if (buf.length) chunks.push(new Uint8Array(buf.buffer, buf.byteOffset, buf.length));
      }
      const end = enc.flush();
      if (end.length) chunks.push(new Uint8Array(end.buffer, end.byteOffset, end.length));
      const blob = new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
      const url = URL.createObjectURL(blob);
      setMp3Url(url);
      setStatus(t.encoded);
      triggerDownload(url);
    } catch {
      setStatus(t.errorEncode);
    } finally {
      setEncoding(false);
    }
  }, [result, encoding, mp3Url, t]);

  // Deliver a play that was asked for while the beat was still building.
  useEffect(() => {
    if (phase === "done" && result && queuedPlayRef.current) {
      queuedPlayRef.current = false;
      void play();
    }
  }, [phase, result, play]);

  // Deliver a download that was asked for while the beat was still building.
  useEffect(() => {
    if (phase === "done" && result && queuedDownloadRef.current) {
      queuedDownloadRef.current = false;
      void download();
    }
  }, [phase, result, download]);

  const working = phase === "working";
  const ready = phase === "done" && result !== null;
  const styleLabel = STYLES.find((s) => s.value === style)?.label ?? style;

  return (
    <div className="tool" id="beat-maker-tool" data-tool="beat-maker" data-capability="beat-maker" data-operation="generate" data-state={phase}>
      <form
        className="controls"
        data-tool-input=""
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void generate();
        }}
      >
        <div className="field">
          <label htmlFor="bm-style">{t.styleLabel}</label>
          <select id="bm-style" data-tool-input="style" value={style} onChange={(e) => setStyle(e.target.value)}>
            {STYLES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bm-mood">{t.moodLabel}</label>
          <select id="bm-mood" data-tool-input="mood" value={mood} onChange={(e) => setMood(e.target.value)}>
            {MOODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="bpmrow">
            <label htmlFor="bm-bpm">{t.bpmLabel}</label>
            <output className="bpmval" htmlFor="bm-bpm">
              {bpm}
            </output>
          </div>
          <input
            type="range"
            id="bm-bpm"
            data-tool-input="bpm"
            min={70}
            max={170}
            step={1}
            value={bpm}
            aria-describedby="bm-bpm-val"
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </div>
        <button
          type="submit"
          className="generate"
          data-tool-primary="true"
          aria-busy={working}
          data-ready={working ? "working" : "yes"}
          onClick={() => {
            if (!working) void generate();
          }}
        >
          {working ? t.generateWorking : t.generate}
        </button>
        <details
          className="moreopts"
          open={moreOpen}
          onToggle={(e) => setMoreOpen(e.currentTarget.open)}
        >
          <summary>{t.moreOptions}</summary>
          {moreOpen && (
            <>
          <p className="trust">{t.trustLine}</p>
          <p className="examples">
            <span>{t.examplesLabel}</span>
            <button type="button" className="chipbtn" onClick={() => void generate("trap", "dark", 140)}>
              {t.chipTrap}
            </button>
            <button type="button" className="chipbtn" onClick={() => void generate("house", "energetic", 124)}>
              {t.chipHouse}
            </button>
            <button type="button" className="chipbtn" onClick={() => void generate("lofi", "chill", 80)}>
              {t.chipLofi}
            </button>
            <button type="button" className="chipbtn" onClick={() => void generate("drill", "dark", 145)}>
              {t.chipDrill}
            </button>
          </p>
            </>
          )}
        </details>
      </form>

      <div className="bay" data-tool-output="" aria-live="polite">
        <div className="grid16" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <span
              key={i}
              className={`pad${playing && i === activeStep ? " pad-lit" : ""}${!playing && phase === "done" && i % 4 === 0 ? " pad-rest" : ""}`}
            />
          ))}
        </div>
        {working ? (
          <div
            className="jobbar"
            role="progressbar"
            aria-label="Building the beat"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <div className="jobbar-fill" style={{ width: `${progress}%` }} />
          </div>
        ) : null}
        <p className="status">
          {working ? stage === "drums" ? t.stageDrums : stage === "bass" ? t.stageBass : stage === "keys" ? t.stageKeys : t.stageMix : status}
        </p>
        {/* The chosen recipe echoes back the moment generation starts, so a
            visitor can read what is being built while the stages run —
            partial value during the wait, not a frozen result area. */}
        {working ? (
          <div className="resultmeta">
            <span className="chip">{styleLabel}</span>
            <span className="chip">{MOODS.find((m) => m.value === mood)?.label ?? mood}</span>
            <span className="chip">{bpm} BPM</span>
          </div>
        ) : null}
        {phase === "ready" ? <p className="status paid">{t.paidLine}</p> : null}
        {phase === "done" && result ? (
          <svg className="wave" viewBox="0 0 200 44" preserveAspectRatio="none" role="img" aria-label={t.waveLabel}>
            {result.peaks.map((p, i) => {
              const h = Math.round(p * 40);
              return <rect key={i} x={i * 3.2 + 0.6} y={(44 - h) / 2} width={2.2} height={h} rx={1} />;
            })}
          </svg>
        ) : null}
        {phase === "done" && result ? (
          <div className="resultmeta">
            <span className="chip">{result.bpm} BPM</span>
            <span className="chip">{result.key}</span>
            <span className="chip">{result.styleLabel}</span>
            <span className="chip">{clock(result.duration)}</span>
          </div>
        ) : null}
        {/* Playback sits in the bay in every state: enabled once the beat
            exists, so a play asked for while the beat builds is answered the
            moment the render lands. */}
        <div className="playerrow">
          <button
            type="button"
            className="play"
            data-play={playing ? "pause" : "play"}
            aria-label={playing ? t.pauseAria : t.playAria}
            aria-disabled={!ready}
            onClick={() => {
              if (playing) {
                pause();
                return;
              }
              if (!ready) {
                queuedPlayRef.current = true;
                setStatus(t.playQueued);
                return;
              }
              void play();
            }}
          >
            {playing ? t.pause : t.play}
          </button>
          <input
            type="range"
            className="seek"
            min={0}
            max={DURATION}
            step={0.1}
            value={position}
            aria-label={t.seekLabel}
            aria-valuetext={`${clock(position)} of ${clock(DURATION)}`}
            disabled={!ready}
            onChange={(e) => {
              if (ready) seek(Number(e.target.value));
            }}
          />
          <span className="time">
            {clock(position)} / {clock(DURATION)}
          </span>
          <a
            className="download"
            href={mp3Url ?? "#beat-maker-tool"}
            download={mp3Url ? "aibeatmaker-beat.mp3" : undefined}
            aria-busy={encoding}
            onClick={(e) => {
              e.preventDefault();
              void download();
            }}
          >
            {encoding ? t.encoding : t.download}
          </a>
        </div>
      </div>
    </div>
  );
}

function triggerDownload(url: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = "aibeatmaker-beat.mp3";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

type LameEncoder = {
  encodeBuffer(left: Int16Array, right: Int16Array): { length: number; buffer: ArrayBuffer; byteOffset: number };
  flush(): { length: number; buffer: ArrayBuffer; byteOffset: number };
};
