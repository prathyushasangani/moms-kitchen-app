"use client";

import React, { useState } from "react";
import { allIngredients, recipes, Recipe } from "@/data/recipes";
import { useAppContext } from "@/context/AppContext";

export default function Pantry() {
  const { addMissingToShop } = useAppContext();
  const [selectedIngredients, setSelectedIngredients] = useState<Set<string>>(new Set());
  const [matchingResults, setMatchingResults] = useState<
    (Recipe & { matched: string[]; missing: string[]; matchPercent: number })[] | null
  >(null);

  const toggleIngredient = (ing: string) => {
    const newSet = new Set(selectedIngredients);
    if (newSet.has(ing)) {
      newSet.delete(ing);
    } else {
      newSet.add(ing);
    }
    setSelectedIngredients(newSet);
  };

  const selectCommon = () => {
    const common = [
      "Onion", "Tomato", "Potatoes", "Garlic", "Ginger", "Oil", "Salt", 
      "Turmeric Powder", "Green Chilies", "Coriander Leaves", "Cumin Seeds", "Garam Masala"
    ];
    const newSet = new Set(selectedIngredients);
    common.forEach((ing) => newSet.add(ing));
    setSelectedIngredients(newSet);
  };

  const clearIngredients = () => {
    setSelectedIngredients(new Set());
    setMatchingResults(null);
  };

  const findMatchingRecipes = () => {
    if (selectedIngredients.size === 0) {
      alert("Please select at least one ingredient!");
      return;
    }

    const results = recipes
      .map((r) => {
        const recipeIngs = r.ingredients.map((i) => i.item);
        const matched = recipeIngs.filter((ing) => selectedIngredients.has(ing));
        const missing = recipeIngs.filter((ing) => !selectedIngredients.has(ing));
        const matchPercent = Math.round((matched.length / recipeIngs.length) * 100);
        return { ...r, matched, missing, matchPercent };
      })
      .filter((r) => r.matchPercent >= 40)
      .sort((a, b) => b.matchPercent - a.matchPercent);

    setMatchingResults(results);
    setTimeout(() => {
      document.getElementById("matchingResults")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  return (
    <section id="pantry" className="py-20 sm:py-28 bg-gradient-to-b from-cream-50 to-warm-50 relative noise-overlay">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-herb-100 text-herb-600 text-sm font-semibold mb-4">
            SMART MATCHING
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-warm-900 mb-4">What's in My Kitchen?</h2>
          <p className="text-warm-500 text-lg max-w-2xl mx-auto">
            Select the ingredients you have on hand, and we'll tell you what you can cook right now!
          </p>
        </div>

        <div className="max-w-4xl mx-auto">
          {/* Ingredient Selection */}
          <div className="bg-white rounded-3xl shadow-xl shadow-warm-200/30 border border-warm-100 p-6 sm:p-8 mb-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-display text-xl font-bold text-warm-800 flex items-center gap-2">
                <i className="fas fa-basket-shopping text-warm-400"></i> Select Your Ingredients
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={selectCommon}
                  className="px-3 py-1.5 rounded-lg bg-warm-100 text-warm-600 text-xs font-semibold hover:bg-warm-200 transition-all"
                >
                  Common Items
                </button>
                <button
                  onClick={clearIngredients}
                  className="px-3 py-1.5 rounded-lg bg-spice-50 text-spice-500 text-xs font-semibold hover:bg-spice-100 transition-all"
                >
                  Clear All
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mb-6">
              {allIngredients.map((ing) => (
                <button
                  key={ing}
                  onClick={() => toggleIngredient(ing)}
                  className={`ingredient-tag px-3 py-1.5 rounded-xl border text-sm font-medium ${
                    selectedIngredients.has(ing)
                      ? "selected bg-gradient-to-r from-warm-500 to-warm-600 text-white border-transparent"
                      : "bg-warm-50 border-warm-200 text-warm-600"
                  }`}
                >
                  {ing}
                </button>
              ))}
            </div>
            <button
              onClick={findMatchingRecipes}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-herb-400 to-herb-500 text-white font-semibold text-lg shadow-lg shadow-herb-300/30 hover:shadow-herb-400/50 hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
            >
              <i className="fas fa-wand-magic-sparkles"></i>
              Find What I Can Make
            </button>
          </div>

          {/* Matching Results */}
          {matchingResults !== null && (
            <div id="matchingResults">
              {matchingResults.length === 0 ? (
                <div className="col-span-2 text-center py-10">
                  <span className="text-5xl block mb-3">🤔</span>
                  <h4 className="font-display text-xl font-bold text-warm-700 mb-1">No matches found</h4>
                  <p className="text-warm-500 text-sm">Try selecting more ingredients</p>
                </div>
              ) : (
                <>
                  <h3 className="font-display text-2xl font-bold text-warm-800 mb-6 flex items-center gap-2">
                    <i className="fas fa-check-circle text-herb-400"></i>
                    You can make these recipes!
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {matchingResults.map((r) => (
                      <div
                        key={r.id}
                        className="bg-white rounded-2xl p-5 border border-warm-100 shadow-sm hover:shadow-md transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <span className="text-3xl">{r.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-display font-bold text-warm-800 truncate">{r.name}</h4>
                            <p className="text-xs text-warm-400">
                              {r.matched.length}/{r.ingredients.length} ingredients matched
                            </p>
                          </div>
                          <div className="relative w-14 h-14">
                            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                              <circle cx="28" cy="28" r="24" fill="none" stroke="#FFEFD6" strokeWidth="4" />
                              <circle
                                cx="28"
                                cy="28"
                                r="24"
                                fill="none"
                                stroke={r.matchPercent >= 80 ? "#48BB78" : r.matchPercent >= 60 ? "#FFA64D" : "#F56565"}
                                strokeWidth="4"
                                strokeLinecap="round"
                                strokeDasharray={2 * Math.PI * 24}
                                strokeDashoffset={2 * Math.PI * 24 * (1 - r.matchPercent / 100)}
                              />
                            </svg>
                            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-warm-700">
                              {r.matchPercent}%
                            </span>
                          </div>
                        </div>
                        {r.missing.length > 0 ? (
                          <div className="text-xs text-warm-500 mb-2">
                            <i className="fas fa-shopping-cart mr-1 text-warm-400"></i>Missing: {r.missing.slice(0, 4).join(", ")}
                            {r.missing.length > 4 ? ` +${r.missing.length - 4} more` : ""}
                          </div>
                        ) : (
                          <div className="text-xs text-herb-500 font-semibold">
                            <i className="fas fa-check-circle mr-1"></i>You have everything!
                          </div>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            addMissingToShop(r, r.missing);
                          }}
                          className="mt-2 w-full py-2 rounded-lg bg-warm-50 text-warm-600 text-xs font-semibold hover:bg-warm-100 transition-all"
                        >
                          <i className="fas fa-cart-plus mr-1"></i> Add Missing to Shopping List
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
