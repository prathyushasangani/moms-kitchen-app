"use client";

import React, { useState } from "react";
import { useAppContext } from "@/context/AppContext";

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { shoppingList } = useAppContext();

  const shopCount = shoppingList.filter((s) => !s.checked).length;

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const openShoppingList = () => {
    const event = new CustomEvent("openShopModal");
    window.dispatchEvent(event);
  };

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-cream-50/80 backdrop-blur-xl border-b border-warm-200/50 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-warm-400 to-spice-500 flex items-center justify-center shadow-lg shadow-warm-300/30">
                <i className="fas fa-utensils text-white text-sm sm:text-base"></i>
              </div>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-warm-800 leading-tight">Mom's Kitchen</h1>
                <p className="text-[10px] sm:text-xs text-warm-500 font-medium tracking-wider uppercase">Cooked with Love</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-1">
              <button onClick={() => scrollToSection("recipes")} className="px-4 py-2 rounded-xl text-sm font-medium text-warm-700 hover:bg-warm-100 transition-all">Recipes</button>
              <button onClick={() => scrollToSection("pantry")} className="px-4 py-2 rounded-xl text-sm font-medium text-warm-700 hover:bg-warm-100 transition-all">What's in My Kitchen</button>
              <button onClick={() => scrollToSection("timer")} className="px-4 py-2 rounded-xl text-sm font-medium text-warm-700 hover:bg-warm-100 transition-all">Timer</button>
              <button onClick={() => scrollToSection("tips")} className="px-4 py-2 rounded-xl text-sm font-medium text-warm-700 hover:bg-warm-100 transition-all">Tips</button>
              <button onClick={openShoppingList} className="ml-3 px-5 py-2.5 rounded-xl bg-gradient-to-r from-warm-400 to-warm-500 text-white text-sm font-semibold shadow-lg shadow-warm-300/30 hover:shadow-warm-400/50 hover:scale-105 transition-all flex items-center gap-2">
                <i className="fas fa-shopping-basket text-xs"></i>
                <span>Shopping List</span>
                {shopCount > 0 && (
                  <span className="flex w-5 h-5 rounded-full bg-spice-500 text-white text-[10px] font-bold items-center justify-center">
                    {shopCount}
                  </span>
                )}
              </button>
            </div>
            <button onClick={() => setMobileMenuOpen(true)} className="md:hidden w-10 h-10 rounded-xl bg-warm-100 flex items-center justify-center">
              <i className="fas fa-bars text-warm-700"></i>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div className={`mobile-menu fixed inset-0 z-[60] bg-cream-50 md:hidden ${mobileMenuOpen ? "open" : ""}`}>
        <div className="flex items-center justify-between p-4 border-b border-warm-200">
          <h2 className="font-display text-xl font-bold text-warm-800">Menu</h2>
          <button onClick={() => setMobileMenuOpen(false)} className="w-10 h-10 rounded-xl bg-warm-100 flex items-center justify-center">
            <i className="fas fa-times text-warm-700"></i>
          </button>
        </div>
        <div className="p-6 flex flex-col gap-2">
          <button onClick={() => { scrollToSection("recipes"); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-warm-800 font-medium hover:bg-warm-100 transition-all flex items-center gap-3"><i className="fas fa-book-open text-warm-400 w-6"></i> Recipes</button>
          <button onClick={() => { scrollToSection("pantry"); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-warm-800 font-medium hover:bg-warm-100 transition-all flex items-center gap-3"><i className="fas fa-search text-warm-400 w-6"></i> What's in My Kitchen</button>
          <button onClick={() => { scrollToSection("timer"); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-warm-800 font-medium hover:bg-warm-100 transition-all flex items-center gap-3"><i className="fas fa-clock text-warm-400 w-6"></i> Timer</button>
          <button onClick={() => { scrollToSection("tips"); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-warm-800 font-medium hover:bg-warm-100 transition-all flex items-center gap-3"><i className="fas fa-lightbulb text-warm-400 w-6"></i> Tips</button>
          <button onClick={() => { openShoppingList(); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-warm-800 font-medium hover:bg-warm-100 transition-all flex items-center gap-3"><i className="fas fa-shopping-basket text-warm-400 w-6"></i> Shopping List</button>
        </div>
      </div>
    </>
  );
}
