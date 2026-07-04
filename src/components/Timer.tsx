"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAppContext } from "@/context/AppContext";

export default function Timer() {
  const { showToast } = useAppContext();
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTotal, setTimerTotal] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customMin, setCustomMin] = useState<number | "">(0);
  const [customSec, setCustomSec] = useState<number | "">(0);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const handleSetTimer = (e: CustomEvent<{ minutes: number }>) => {
      setTimerPreset(e.detail.minutes);
    };
    window.addEventListener("setTimer" as any, handleSetTimer);
    return () => window.removeEventListener("setTimer" as any, handleSetTimer);
  }, []);

  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      timerRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setTimerRunning(false);
            showToast("⏰ Timer is up! Your food is ready!", "success");
            playAlarm();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (!timerRunning && timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning, timerSeconds, showToast]);

  const setTimerPreset = (minutes: number) => {
    const seconds = minutes * 60;
    setTimerSeconds(seconds);
    setTimerTotal(seconds);
    showToast(`Timer set for ${minutes} minute${minutes > 1 ? "s" : ""}`, "info");
  };

  const startTimer = () => {
    let seconds = timerSeconds;
    if (seconds <= 0) {
      const min = typeof customMin === "number" ? customMin : 0;
      const sec = typeof customSec === "number" ? customSec : 0;
      seconds = min * 60 + sec;
      setTimerSeconds(seconds);
      setTimerTotal(seconds);
    }
    if (seconds <= 0) {
      showToast("Please set a time first!", "error");
      return;
    }
    setTimerRunning(true);
  };

  const pauseTimer = () => {
    setTimerRunning(false);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setTimerSeconds(0);
    setTimerTotal(0);
  };

  const playAlarm = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContext();
      [0, 200, 400, 800, 1000].forEach((delay) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.value = 0.15;
        osc.start(ctx.currentTime + delay / 1000);
        osc.stop(ctx.currentTime + delay / 1000 + 0.15);
      });
    } catch (e) {}
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const circumference = 2 * Math.PI * 105;
  const progress = timerTotal > 0 ? timerSeconds / timerTotal : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <section id="timer" className="py-20 sm:py-28 bg-warm-900 relative overflow-hidden noise-overlay">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-warm-500 blur-[100px]"></div>
        <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full bg-spice-500 blur-[120px]"></div>
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-warm-800 text-warm-300 text-sm font-semibold mb-4">
            COOKING TIMER
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">Set Your Timer</h2>
          <p className="text-warm-400 text-lg">Never overcook again! Quick presets or set your own time.</p>
        </div>

        <div className="bg-warm-800/50 backdrop-blur-xl rounded-3xl border border-warm-700/50 p-8 sm:p-12">
          {/* Preset Buttons */}
          <div className="flex flex-wrap justify-center gap-3 mb-10">
            {[1, 3, 5, 10, 15, 20, 30, 45, 60].map((min) => (
              <button
                key={min}
                onClick={() => setTimerPreset(min)}
                className="px-5 py-2.5 rounded-xl bg-warm-700/50 text-warm-200 font-medium hover:bg-warm-600/50 transition-all border border-warm-600/30"
              >
                {min === 60 ? "1 hour" : `${min} min`}
              </button>
            ))}
          </div>

          {/* Timer Display */}
          <div className="flex justify-center mb-10">
            <div className="relative">
              <svg width="240" height="240" viewBox="0 0 240 240" className="transform -rotate-90">
                <circle cx="120" cy="120" r="105" fill="none" stroke="#3D2500" strokeWidth="8" />
                <circle
                  id="timerRing"
                  cx="120"
                  cy="120"
                  r="105"
                  fill="none"
                  stroke="url(#timerGrad)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="timer-ring"
                />
                <defs>
                  <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFA64D" />
                    <stop offset="100%" stopColor="#E53E3E" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="font-display text-5xl sm:text-6xl font-bold text-white tracking-tight">
                  {formatTime(timerSeconds)}
                </div>
                <div className="text-warm-400 text-sm font-medium mt-1">
                  {timerSeconds === 0 && !timerRunning
                    ? "Set a time to start"
                    : timerRunning
                    ? "Cooking..."
                    : timerSeconds > 0 && !timerRunning
                    ? "Paused"
                    : "Done! 🎉"}
                </div>
              </div>
            </div>
          </div>

          {/* Custom Time Input & Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
            <div className="flex items-center gap-2 bg-warm-700/50 rounded-xl px-4 py-3 border border-warm-600/30">
              <input
                type="number"
                min="0"
                max="180"
                value={customMin}
                onChange={(e) => setCustomMin(e.target.value ? parseInt(e.target.value) : "")}
                className="w-16 bg-transparent text-white text-center text-xl font-bold outline-none"
                placeholder="min"
              />
              <span className="text-warm-400 font-medium">min</span>
              <span className="text-warm-600">:</span>
              <input
                type="number"
                min="0"
                max="59"
                value={customSec}
                onChange={(e) => setCustomSec(e.target.value ? parseInt(e.target.value) : "")}
                className="w-16 bg-transparent text-white text-center text-xl font-bold outline-none"
                placeholder="sec"
              />
              <span className="text-warm-400 font-medium">sec</span>
            </div>
          </div>
          <div className="flex justify-center gap-4">
            {!timerRunning ? (
              <button
                onClick={startTimer}
                className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-warm-400 to-warm-500 text-white font-semibold shadow-lg shadow-warm-500/30 hover:scale-105 transition-all flex items-center gap-2"
              >
                <i className="fas fa-play text-sm"></i> Start
              </button>
            ) : (
              <button
                onClick={pauseTimer}
                className="px-8 py-3.5 rounded-2xl bg-warm-600 text-white font-semibold hover:scale-105 transition-all flex items-center gap-2"
              >
                <i className="fas fa-pause text-sm"></i> Pause
              </button>
            )}
            <button
              onClick={resetTimer}
              className="px-8 py-3.5 rounded-2xl bg-warm-700/50 text-warm-300 font-semibold border border-warm-600/30 hover:scale-105 transition-all flex items-center gap-2"
            >
              <i className="fas fa-rotate-right text-sm"></i> Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
