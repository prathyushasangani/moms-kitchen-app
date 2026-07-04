"use client";

import React, { useEffect, useState } from "react";
import { recipes } from "@/data/recipes";

export default function Hero() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const target = recipes.length;
    const duration = 1500;
    const step = target / (duration / 16);
    let current = 0;
    
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, 16);

    return () => clearInterval(timer);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className="hero-bg noise-overlay pt-28 sm:pt-36 pb-20 sm:pb-32 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-warm-200/60 text-warm-700 text-sm font-medium mb-6 animate-fadeInUp">
              <i className="fas fa-heart text-spice-400 text-xs"></i>
              <span>Homemade recipes, just like mom makes</span>
            </div>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-warm-900 leading-[1.1] mb-6 animate-fadeInUp stagger-1">
              Cook with{" "}
              <span className="relative inline-block">
                <span className="relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-warm-500 to-spice-500">
                  Confidence
                </span>
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none">
                  <path d="M2 8C40 2 80 2 100 6C120 10 160 4 198 8" stroke="var(--color-warm-500)" strokeWidth="3" strokeLinecap="round" opacity="0.4" />
                </svg>
              </span>
              <br />& Love
            </h2>
            <p className="text-warm-600 text-lg sm:text-xl max-w-xl mx-auto lg:mx-0 mb-8 animate-fadeInUp stagger-2 leading-relaxed">
              Your personal recipe book with step-by-step instructions, smart ingredient matching, built-in timer, and shopping list — all in one place.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fadeInUp stagger-3">
              <button onClick={() => scrollToSection("recipes")} className="px-8 py-4 rounded-2xl bg-gradient-to-r from-warm-400 to-warm-500 text-white font-semibold text-lg shadow-xl shadow-warm-400/30 hover:shadow-warm-500/50 hover:scale-105 transition-all flex items-center justify-center gap-3">
                <i className="fas fa-fire-burner"></i>
                Start Cooking
              </button>
              <button onClick={() => scrollToSection("pantry")} className="px-8 py-4 rounded-2xl bg-white/80 backdrop-blur text-warm-700 font-semibold text-lg border-2 border-warm-200 hover:border-warm-400 hover:scale-105 transition-all flex items-center justify-center gap-3">
                <i className="fas fa-magnifying-glass text-warm-400"></i>
                What Can I Make?
              </button>
            </div>
            <div className="flex items-center gap-8 mt-10 justify-center lg:justify-start animate-fadeInUp stagger-4">
              <div className="text-center">
                <p className="font-display text-2xl sm:text-3xl font-bold text-warm-800">{count}</p>
                <p className="text-xs text-warm-500 font-medium">Recipes</p>
              </div>
              <div className="w-px h-10 bg-warm-200"></div>
              <div className="text-center">
                <p className="font-display text-2xl sm:text-3xl font-bold text-warm-800">5</p>
                <p className="text-xs text-warm-500 font-medium">Categories</p>
              </div>
              <div className="w-px h-10 bg-warm-200"></div>
              <div className="text-center">
                <p className="font-display text-2xl sm:text-3xl font-bold text-warm-800">
                  <i className="fas fa-infinity text-warm-500"></i>
                </p>
                <p className="text-xs text-warm-500 font-medium">Love</p>
              </div>
            </div>
          </div>
          <div className="relative flex justify-center animate-fadeInUp stagger-3">
            <div className="relative">
              <div className="absolute -top-6 -left-6 w-16 h-16 rounded-2xl bg-gradient-to-br from-spice-300 to-spice-400 flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: "0s" }}>
                <span className="text-3xl">🍅</span>
              </div>
              <div className="absolute -top-4 -right-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-herb-300 to-herb-400 flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: "0.5s" }}>
                <span className="text-2xl">🌿</span>
              </div>
              <div className="absolute -bottom-4 -left-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-warm-300 to-warm-400 flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: "1s" }}>
                <span className="text-2xl">🧄</span>
              </div>
              <div className="absolute -bottom-6 -right-6 w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-300 to-yellow-400 flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: "1.5s" }}>
                <span className="text-3xl">🌶️</span>
              </div>
              <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-[3rem] bg-gradient-to-br from-warm-200 via-warm-100 to-cream-200 shadow-2xl shadow-warm-300/30 flex items-center justify-center relative overflow-hidden border-4 border-white/50">
                <div className="text-center">
                  <div className="relative inline-block">
                    <span className="text-8xl">🍳</span>
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex gap-1">
                      <div className="w-1.5 h-8 bg-warm-300/60 rounded-full steam-line"></div>
                      <div className="w-1.5 h-10 bg-warm-300/40 rounded-full steam-line"></div>
                      <div className="w-1.5 h-7 bg-warm-300/50 rounded-full steam-line"></div>
                    </div>
                  </div>
                  <p className="font-display text-xl font-bold text-warm-700 mt-4">Ready to Cook?</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
