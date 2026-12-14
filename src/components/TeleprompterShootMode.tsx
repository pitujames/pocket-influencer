"use client";

import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Sparkles,
  ArrowLeft,
  Volume2,
  Camera,
} from "lucide-react";
import type { CallSheet } from "@/domain/call-sheet";

export function TeleprompterShootMode({
  sheet,
  projectId,
  checkedBeats,
  onToggleBeat,
  onResetBeats,
  onClose,
}: {
  sheet: CallSheet;
  projectId: string;
  checkedBeats: Record<number, boolean>;
  onToggleBeat: (index: number) => void;
  onResetBeats: () => void;
  onClose: () => void;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1); // 0.5x, 1x, 1.5x, 2x
  const [fontSize, setFontSize] = useState<"normal" | "large" | "huge">("large");
  const [isMirrored, setIsMirrored] = useState(false);
  const initialHookIdx = () => {
    if (!sheet.hook || !sheet.hookOptions?.length) return 0;
    const foundIdx = sheet.hookOptions.findIndex((h) => h.trim() === sheet.hook.trim());
    return foundIdx >= 0 ? foundIdx : 0;
  };
  const [selectedHookIdx, setSelectedHookIdx] = useState(initialHookIdx);
  const containerRef = useRef<HTMLDivElement>(null);
  const animFrameRef = useRef<number | null>(null);

  const hooks = sheet.hookOptions && sheet.hookOptions.length ? sheet.hookOptions : [sheet.hook];
  const activeHook = hooks[selectedHookIdx] ?? sheet.hook;
  const filmedCount = Object.values(checkedBeats).filter(Boolean).length;

  // Auto-scroll loop
  useEffect(() => {
    if (!isPlaying) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    let lastTime = performance.now();
    const scrollStep = (currentTime: number) => {
      const delta = currentTime - lastTime;
      lastTime = currentTime;
      if (containerRef.current) {
        // Base scroll: ~30px per sec at 1x
        const pxPerMs = (speed * 32) / 1000;
        containerRef.current.scrollTop += delta * pxPerMs;
        if (
          containerRef.current.scrollTop + containerRef.current.clientHeight >=
          containerRef.current.scrollHeight - 4
        ) {
          setIsPlaying(false);
          return;
        }
      }
      animFrameRef.current = requestAnimationFrame(scrollStep);
    };

    animFrameRef.current = requestAnimationFrame(scrollStep);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying, speed]);

  // Keyboard shortcut: Space toggles scroll, Escape exits
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleToggle = (index: number) => {
    onToggleBeat(index);
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(40);
      } catch {}
    }
  };

  const resetScroll = () => {
    setIsPlaying(false);
    if (containerRef.current) containerRef.current.scrollTop = 0;
  };

  const fontClasses = {
    normal: "font-size-normal",
    large: "font-size-large",
    huge: "font-size-huge",
  };

  return (
    <div className={`teleprompter-root ${fontClasses[fontSize]} ${isMirrored ? "mirrored-text" : ""}`}>
      {/* Sticky Top Controls */}
      <header className="teleprompter-header">
        <div className="teleprompter-header-left">
          <button type="button" className="teleprompter-btn secondary" onClick={onClose}>
            <ArrowLeft size={16} /> Exit Shoot Mode
          </button>
          <div className="teleprompter-progress-pill">
            <CheckCircle2 size={14} /> Filmed {filmedCount} / {sheet.beats.length} beats
          </div>
        </div>

        <div className="teleprompter-header-controls">
          <button
            type="button"
            className={`teleprompter-btn ${isPlaying ? "warning" : "primary"}`}
            onClick={() => setIsPlaying((p) => !p)}
            title="Spacebar toggles play/pause"
          >
            {isPlaying ? (
              <>
                <Pause size={16} /> Pause
              </>
            ) : (
              <>
                <Play size={16} /> Start Scroll
              </>
            )}
          </button>

          <div className="teleprompter-speed-group" role="group" aria-label="Scroll speed">
            {[0.5, 1, 1.5, 2].map((s) => (
              <button
                key={s}
                type="button"
                className={`teleprompter-tab ${speed === s ? "active" : ""}`}
                onClick={() => setSpeed(s)}
              >
                {s}x
              </button>
            ))}
          </div>

          <div className="teleprompter-font-group" role="group" aria-label="Font size">
            {(["normal", "large", "huge"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                className={`teleprompter-tab ${fontSize === sz ? "active" : ""}`}
                onClick={() => setFontSize(sz)}
              >
                {sz === "normal" ? "A" : sz === "large" ? "A+" : "A++"}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`teleprompter-tab ${isMirrored ? "active" : ""}`}
            onClick={() => setIsMirrored((m) => !m)}
            title="Mirror text for prompter glass rigs"
          >
            🪞 Mirror
          </button>

          <button type="button" className="teleprompter-tab" onClick={resetScroll} title="Scroll to top">
            <RotateCcw size={14} /> Top
          </button>
        </div>
      </header>

      {/* Prompter Scroll Window */}
      <div className="teleprompter-scroll-body" ref={containerRef}>
        <div className="teleprompter-content-wrap">
          {/* Title & Metadata */}
          <div className="teleprompter-title-card">
            <span className="teleprompter-badge">📱 FIELD SHOOT MODE</span>
            <h1>{sheet.title}</h1>
            <p className="teleprompter-meta">
              {sheet.language} · {sheet.approved ? "Approved Plan" : "Draft Plan"} · {sheet.beats.length} beats
            </p>
          </div>

          {/* 3-Hook Angle Switcher */}
          <section className="teleprompter-hook-card">
            <div className="teleprompter-hook-header">
              <h2>
                <Sparkles size={16} /> Say this first (Hook Take)
              </h2>
              {hooks.length > 1 && (
                <div className="teleprompter-hook-tabs">
                  {hooks.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`teleprompter-hook-tab ${selectedHookIdx === i ? "active" : ""}`}
                      onClick={() => setSelectedHookIdx(i)}
                    >
                      Take {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="teleprompter-hook-text">“{activeHook}”</p>
          </section>

          {/* Story Beats */}
          <section className="teleprompter-beats-container">
            {sheet.beats.length > 0 ? (
              sheet.beats.map((beat, idx) => {
                const isDone = Boolean(checkedBeats[idx]);
                return (
                  <article
                    key={idx}
                    className={`teleprompter-beat-card ${isDone ? "is-filmed" : ""}`}
                    onClick={() => handleToggle(idx)}
                  >
                    <div className="teleprompter-beat-top">
                      <span className="teleprompter-beat-time">
                        {idx === 0
                          ? `🎬 BEAT 1 · OPENING SHOT (${beat.time})`
                          : idx === sheet.beats.length - 1
                          ? `🔄 FINAL BEAT · LOOP & SHARE (${beat.time})`
                          : `BEAT ${idx + 1} · ${beat.time}`}
                      </span>
                      <button
                        type="button"
                        className={`teleprompter-check-btn ${isDone ? "checked" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(idx);
                        }}
                      >
                        {isDone ? (
                          <>
                            <CheckCircle2 size={16} /> Filmed
                          </>
                        ) : (
                          <span>Tap to check</span>
                        )}
                      </button>
                    </div>

                    <div className="teleprompter-dialogue">{beat.say}</div>

                    {beat.show && (
                      <div className="teleprompter-show-cue">
                        <Camera size={14} /> <strong>SHOW FIRST (VISUAL INTERRUPT):</strong> {beat.show}
                      </div>
                    )}
                  </article>
                );
              })
            ) : (
              <div className="teleprompter-beat-card">
                <div className="teleprompter-dialogue">{sheet.story || "No timed story saved yet. Open full plan to finish."}</div>
              </div>
            )}
          </section>

          {/* Payoff & Reminders */}
          <footer className="teleprompter-footer-card">
            <h3>Honest Payoff (Before CTA)</h3>
            <p>{sheet.payoff}</p>
            {sheet.setup && (
              <details className="teleprompter-setup-details">
                <summary>Setup & Camera Props</summary>
                <pre>{sheet.setup}</pre>
              </details>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
