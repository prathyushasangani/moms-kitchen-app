"use client";

import React from "react";
import { useAppContext } from "@/context/AppContext";

export default function Footer() {
  const { showToast, favorites, shoppingList } = useAppContext();

  const exportData = () => {
    const data = { favorites, shoppingList, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "moms-kitchen-data.json";
    a.click();
    showToast("Data exported successfully!", "success");
  };

  const clearData = () => {
    if (confirm("Clear all saved data?")) {
      localStorage.clear();
      location.reload();
    }
  };

  return (
    <footer className="bg-warm-900 text-warm-300 py-12 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-warm-400 to-spice-500 flex items-center justify-center">
            <i className="fas fa-utensils text-white text-sm"></i>
          </div>
          <span className="font-display text-xl font-bold text-white">Mom's Kitchen</span>
        </div>
        <p className="text-warm-500 text-sm mb-6">
          Made with <i className="fas fa-heart text-spice-400 text-xs"></i> for the best cook in the world
        </p>
        <div className="flex justify-center gap-4 mb-6">
          <button
            onClick={() => window.print()}
            className="w-10 h-10 rounded-xl bg-warm-800 flex items-center justify-center hover:bg-warm-700 transition-all"
            title="Print Recipes"
          >
            <i className="fas fa-print text-warm-400"></i>
          </button>
          <button
            onClick={exportData}
            className="w-10 h-10 rounded-xl bg-warm-800 flex items-center justify-center hover:bg-warm-700 transition-all"
            title="Export Data"
          >
            <i className="fas fa-download text-warm-400"></i>
          </button>
          <button
            onClick={clearData}
            className="w-10 h-10 rounded-xl bg-warm-800 flex items-center justify-center hover:bg-spice-800 transition-all"
            title="Reset All Data"
          >
            <i className="fas fa-trash text-warm-400"></i>
          </button>
        </div>
        <p className="text-warm-600 text-xs">
          All recipes stored locally on your device. No data is sent anywhere.
        </p>
      </div>
    </footer>
  );
}
