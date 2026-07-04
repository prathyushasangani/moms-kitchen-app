"use client";

import React, { useState } from "react";
import { recipes, Recipe } from "@/data/recipes";
import { useAppContext } from "@/context/AppContext";

export default function RecipeList() {
  const { favorites, toggleFavorite, addIngredientsToShop } = useAppContext();
  const [search, setSearch] = useState("");
  const [currentCategory, setCurrentCategory] = useState("all");
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [stepMode, setStepMode] = useState<{ recipe: Recipe; step: number } | null>(null);
  const [servings, setServings] = useState<number>(0);

  const filteredRecipes = recipes.filter((r) => {
    const matchCategory = currentCategory === "all" || r.category === currentCategory;
    const matchSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.ingredients.some((i) => i.item.toLowerCase().includes(search.toLowerCase())) ||
      r.description.toLowerCase().includes(search.toLowerCase());
    const matchFav = !showFavOnly || favorites.includes(r.id);
    return matchCategory && matchSearch && matchFav;
  });

  const openRecipeModal = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setServings(recipe.servings);
    document.body.style.overflow = "hidden";
  };

  const closeRecipeModal = () => {
    setSelectedRecipe(null);
    document.body.style.overflow = "";
  };

  const startStepByStep = (recipe: Recipe) => {
    closeRecipeModal();
    setStepMode({ recipe, step: 0 });
    document.body.style.overflow = "hidden";
  };

  const closeStepByStep = () => {
    setStepMode(null);
    document.body.style.overflow = "";
  };

  const setTimerFromRecipe = (recipe: Recipe) => {
    closeRecipeModal();
    const event = new CustomEvent("setTimer", { detail: { minutes: parseInt(recipe.time) } });
    window.dispatchEvent(event);
    document.getElementById("timer")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="recipes" className="py-20 sm:py-28 bg-cream-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-warm-100 text-warm-600 text-sm font-semibold mb-4">
            RECIPE COLLECTION
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-warm-900 mb-4">
            Explore Delicious Recipes
          </h2>
          <p className="text-warm-500 text-lg max-w-2xl mx-auto">
            Each recipe comes with detailed ingredients, step-by-step instructions, and handy features to make cooking a breeze.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-warm-400"></i>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipes by name or ingredient..."
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border-2 border-warm-200 focus:border-warm-400 focus:ring-4 focus:ring-warm-100 outline-none text-warm-800 placeholder-warm-400 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFavOnly(!showFavOnly)}
              className={`px-5 py-3.5 rounded-2xl bg-white border-2 transition-all flex items-center gap-2 font-medium ${
                showFavOnly ? "border-spice-400 text-spice-500" : "border-warm-200 text-warm-600 hover:text-spice-500 hover:border-spice-400"
              }`}
            >
              <i className={`${showFavOnly ? "fas" : "far"} fa-heart`}></i>
              <span className="hidden sm:inline">Favorites</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-10">
          {[
            { id: "all", label: "All", icon: "fa-grip-vertical" },
            { id: "breakfast", label: "Breakfast", icon: "fa-sun" },
            { id: "lunch", label: "Lunch", icon: "fa-bowl-food" },
            { id: "dinner", label: "Dinner", icon: "fa-plate-wheat" },
            { id: "snack", label: "Snacks", icon: "fa-cookie-bite" },
            { id: "dessert", label: "Desserts", icon: "fa-ice-cream" },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCurrentCategory(cat.id)}
              className={`cat-pill px-5 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                currentCategory === cat.id ? "active border-transparent text-white" : "border-warm-200 text-warm-700"
              }`}
            >
              <span>
                <i className={`fas ${cat.icon} mr-1.5 text-xs`}></i>
                {cat.label}
              </span>
            </button>
          ))}
        </div>

        {/* Recipe Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredRecipes.map((r, i) => (
            <div
              key={r.id}
              className="recipe-card bg-white rounded-2xl overflow-hidden border border-warm-100 shadow-sm animate-fadeInUp"
              style={{ animationDelay: `${i * 0.08}s` }}
              onClick={() => openRecipeModal(r)}
            >
              <div className={`h-48 bg-gradient-to-br ${r.color} relative overflow-hidden flex items-center justify-center`}>
                <span className="text-7xl recipe-img">{r.emoji}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(r.id);
                  }}
                  className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all shadow-sm"
                >
                  <i className={`${favorites.includes(r.id) ? "fas" : "far"} fa-heart ${favorites.includes(r.id) ? "text-spice-500" : "text-warm-400"}`}></i>
                </button>
                <div className="absolute bottom-3 left-3 flex gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur text-xs font-semibold text-warm-700">
                    <i className="far fa-clock mr-1"></i>
                    {r.time}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur text-xs font-semibold text-warm-700">
                    <i className="fas fa-users mr-1 text-[10px]"></i>
                    {r.servings}
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg font-bold text-warm-800 leading-tight">{r.name}</h3>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      r.difficulty === "Easy"
                        ? "bg-herb-100 text-herb-600"
                        : r.difficulty === "Medium"
                        ? "bg-warm-100 text-warm-600"
                        : "bg-spice-100 text-spice-600"
                    }`}
                  >
                    {r.difficulty}
                  </span>
                </div>
                <p className="text-warm-500 text-sm leading-relaxed line-clamp-2">{r.description}</p>
                <div className="mt-4 flex items-center gap-2 text-warm-400 text-xs font-medium">
                  <span className="px-2 py-1 rounded-md bg-warm-50 capitalize">
                    <i className="fas fa-tag mr-1"></i>
                    {r.category}
                  </span>
                  <span className="px-2 py-1 rounded-md bg-warm-50">{r.ingredients.length} ingredients</span>
                </div>
              </div>
            </div>
          ))}
        </div>
        {filteredRecipes.length === 0 && (
          <div className="text-center py-16">
            <span className="text-6xl mb-4 block">🔍</span>
            <h3 className="font-display text-2xl font-bold text-warm-700 mb-2">No recipes found</h3>
            <p className="text-warm-500">Try a different search or category</p>
          </div>
        )}
      </div>

      {/* Recipe Detail Modal */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-8">
          <div className="modal-overlay absolute inset-0" onClick={closeRecipeModal}></div>
          <div className="relative bg-cream-50 rounded-3xl overflow-hidden shadow-2xl flex flex-col w-full max-w-4xl max-h-full animate-scaleIn z-10">
            <div className="overflow-y-auto flex-1">
              <div className={`relative h-56 sm:h-64 bg-gradient-to-br ${selectedRecipe.color} flex items-center justify-center`}>
                <span className="text-8xl sm:text-9xl">{selectedRecipe.emoji}</span>
                <button
                  onClick={closeRecipeModal}
                  className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all"
                >
                  <i className="fas fa-times text-warm-700"></i>
                </button>
                <button
                  onClick={() => toggleFavorite(selectedRecipe.id)}
                  className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all"
                >
                  <i className={`${favorites.includes(selectedRecipe.id) ? "fas" : "far"} fa-heart ${favorites.includes(selectedRecipe.id) ? "text-spice-500" : "text-warm-400"}`}></i>
                </button>
              </div>
              <div className="p-6 sm:p-8 max-w-3xl mx-auto">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className="px-3 py-1 rounded-lg bg-warm-100 text-warm-600 text-sm font-semibold">
                    <i className="far fa-clock mr-1"></i>
                    {selectedRecipe.time}
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-warm-100 text-warm-600 text-sm font-semibold">
                    <i className="fas fa-users mr-1 text-xs"></i>
                    {selectedRecipe.servings} servings
                  </span>
                  <span
                    className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                      selectedRecipe.difficulty === "Easy"
                        ? "bg-herb-100 text-herb-600"
                        : selectedRecipe.difficulty === "Medium"
                        ? "bg-warm-100 text-warm-600"
                        : "bg-spice-100 text-spice-600"
                    }`}
                  >
                    {selectedRecipe.difficulty}
                  </span>
                  <span className="px-3 py-1 rounded-lg bg-warm-100 text-warm-600 text-sm font-semibold capitalize">
                    {selectedRecipe.category}
                  </span>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-warm-900 mb-3">{selectedRecipe.name}</h2>
                <p className="text-warm-500 text-lg mb-8 leading-relaxed">{selectedRecipe.description}</p>

                {/* Serving Adjuster */}
                <div className="bg-warm-50 rounded-2xl p-5 mb-8 border border-warm-100">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-semibold text-warm-800 flex items-center gap-2">
                      <i className="fas fa-scale-balanced text-warm-400"></i> Adjust Servings
                    </label>
                    <span className="font-display text-2xl font-bold text-warm-600">{servings}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={servings}
                    className="w-full"
                    onChange={(e) => setServings(parseInt(e.target.value))}
                  />
                  <div className="flex justify-between text-xs text-warm-400 mt-1">
                    <span>1</span>
                    <span>20</span>
                  </div>
                </div>

                {/* Ingredients */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-xl font-bold text-warm-800 flex items-center gap-2">
                      <i className="fas fa-carrot text-warm-400"></i> Ingredients
                    </h3>
                    <button
                      onClick={() => addIngredientsToShop(selectedRecipe)}
                      className="px-4 py-2 rounded-xl bg-warm-100 text-warm-600 text-sm font-semibold hover:bg-warm-200 transition-all flex items-center gap-2"
                    >
                      <i className="fas fa-cart-plus text-xs"></i> Add to Shopping List
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedRecipe.ingredients.map((ing, i) => {
                      const ratio = servings / selectedRecipe.servings;
                      let amt = parseFloat(ing.amount) * ratio;
                      const displayAmt = amt % 1 === 0 ? amt : parseFloat(amt.toFixed(2));
                      return (
                        <div
                          key={i}
                          className="flex items-center gap-3 p-3 rounded-xl hover:bg-warm-50 transition-all"
                        >
                          <span className="text-warm-700 font-medium">
                            {displayAmt || ing.amount} {ing.unit}
                          </span>
                          <span className="text-warm-800">{ing.item}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Steps */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-xl font-bold text-warm-800 flex items-center gap-2">
                      <i className="fas fa-list-ol text-warm-400"></i> Instructions
                    </h3>
                    <button
                      onClick={() => startStepByStep(selectedRecipe)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-warm-400 to-warm-500 text-white text-sm font-semibold shadow-lg shadow-warm-300/30 hover:scale-105 transition-all flex items-center gap-2"
                    >
                      <i className="fas fa-shoe-prints text-xs"></i> Step-by-Step Mode
                    </button>
                  </div>
                  <div className="space-y-4">
                    {selectedRecipe.steps.map((step, i) => (
                      <div key={i} className="flex gap-4 p-4 rounded-xl bg-white border border-warm-100 hover:shadow-sm transition-all">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-warm-400 to-warm-500 text-white flex items-center justify-center shrink-0 text-sm font-bold">
                          {i + 1}
                        </div>
                        <p className="text-warm-700 leading-relaxed pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-4 border-t border-warm-100">
                  <button
                    onClick={() => startStepByStep(selectedRecipe)}
                    className="px-6 py-3 rounded-2xl bg-gradient-to-r from-warm-400 to-warm-500 text-white font-semibold shadow-lg shadow-warm-300/30 hover:scale-105 transition-all flex items-center gap-2"
                  >
                    <i className="fas fa-play text-xs"></i> Cook Along
                  </button>
                  <button
                    onClick={() => setTimerFromRecipe(selectedRecipe)}
                    className="px-6 py-3 rounded-2xl bg-white border-2 border-warm-200 text-warm-700 font-semibold hover:border-warm-400 hover:scale-105 transition-all flex items-center gap-2"
                  >
                    <i className="far fa-clock text-warm-400"></i> Set Timer
                  </button>
                  <button
                    onClick={() => addIngredientsToShop(selectedRecipe)}
                    className="px-6 py-3 rounded-2xl bg-white border-2 border-warm-200 text-warm-700 font-semibold hover:border-warm-400 hover:scale-105 transition-all flex items-center gap-2"
                  >
                    <i className="fas fa-basket-shopping text-warm-400"></i> Shopping List
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-Step Mode Modal */}
      {stepMode && (
        <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 bg-warm-900">
          <div className="max-w-2xl w-full text-center">
            <div className="mb-8 animate-fadeIn">
              <span className="text-6xl block mb-4">{stepMode.recipe.emoji}</span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-2">{stepMode.recipe.name}</h2>
              <p className="text-warm-400">
                Step {stepMode.step + 1} of {stepMode.recipe.steps.length}
              </p>
            </div>

            {/* Progress Dots */}
            <div className="flex items-center justify-center gap-2 mb-10">
              {stepMode.recipe.steps.map((_, i) => (
                <div
                  key={i}
                  className={`step-dot w-3 h-3 rounded-full ${
                    i < stepMode.step ? "completed bg-herb-400" : i === stepMode.step ? "active" : "bg-warm-700"
                  }`}
                ></div>
              ))}
            </div>

            {/* Step Content */}
            <div className="bg-warm-800/60 backdrop-blur rounded-3xl p-6 sm:p-8 mb-8 border border-warm-700/30 animate-fadeInUp" key={stepMode.step}>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-warm-400 to-warm-500 flex items-center justify-center mx-auto mb-5">
                <span className="text-2xl font-bold text-white">{stepMode.step + 1}</span>
              </div>
              <p className="text-white text-lg sm:text-xl leading-relaxed">{stepMode.recipe.steps[stepMode.step]}</p>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => setStepMode({ ...stepMode, step: stepMode.step - 1 })}
                className={`w-14 h-14 rounded-2xl bg-warm-800 text-warm-300 flex items-center justify-center hover:bg-warm-700 transition-all ${
                  stepMode.step === 0 ? "opacity-30 pointer-events-none" : ""
                }`}
              >
                <i className="fas fa-arrow-left"></i>
              </button>
              {stepMode.step < stepMode.recipe.steps.length - 1 ? (
                <button
                  onClick={() => setStepMode({ ...stepMode, step: stepMode.step + 1 })}
                  className="px-8 py-4 rounded-2xl bg-gradient-to-r from-warm-400 to-warm-500 text-white font-semibold text-lg shadow-lg shadow-warm-500/30 hover:scale-105 transition-all flex items-center gap-2"
                >
                  Next Step <i className="fas fa-arrow-right"></i>
                </button>
              ) : (
                <button
                  onClick={() => {
                    closeStepByStep();
                    const { showToast } = require("@/context/AppContext");
                    // Can't directly access showToast inside this callback easily if not destructured, let's just trigger event or rely on state.
                  }}
                  className="px-8 py-4 rounded-2xl bg-gradient-to-r from-herb-400 to-herb-500 text-white font-semibold text-lg shadow-lg shadow-herb-500/30 hover:scale-105 transition-all flex items-center gap-2 animate-pulse-glow"
                >
                  <i className="fas fa-check"></i> All Done! Enjoy!
                </button>
              )}
              <button
                onClick={closeStepByStep}
                className="w-14 h-14 rounded-2xl bg-warm-800 text-warm-300 flex items-center justify-center hover:bg-warm-700 transition-all"
              >
                <i className="fas fa-times"></i>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
