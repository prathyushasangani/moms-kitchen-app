"use client";

import React, { useState, useEffect } from "react";
import { useAppContext } from "@/context/AppContext";

export default function ShoppingListModal() {
  const { shoppingList, toggleShopItem, removeShopItem, clearShoppingList, showToast } = useAppContext();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener("openShopModal" as any, handleOpen);
    return () => window.removeEventListener("openShopModal" as any, handleOpen);
  }, []);

  const closeShoppingList = () => {
    setIsOpen(false);
  };

  const copyShoppingList = () => {
    const text = shoppingList.map((s) => `${s.checked ? "✓" : "○"} ${s.item} — ${s.amount} ${s.unit}`).join("\n");
    navigator.clipboard.writeText(text).then(() => showToast("Shopping list copied to clipboard!", "success"));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80] flex justify-end">
      <div className="modal-overlay absolute inset-0" onClick={closeShoppingList}></div>
      <div className="relative w-full max-w-md bg-cream-50 shadow-2xl flex flex-col animate-slideInRight h-full z-10">
        <div className="p-6 border-b border-warm-200 flex items-center justify-between">
          <h3 className="font-display text-2xl font-bold text-warm-800 flex items-center gap-2">
            <i className="fas fa-shopping-basket text-warm-400"></i> Shopping List
          </h3>
          <button
            onClick={closeShoppingList}
            className="w-10 h-10 rounded-xl bg-warm-100 flex items-center justify-center hover:bg-warm-200 transition-all"
          >
            <i className="fas fa-times text-warm-600"></i>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">
          {shoppingList.length === 0 ? (
            <div className="text-center py-16">
              <span className="text-5xl block mb-4">🛒</span>
              <h4 className="font-display text-xl font-bold text-warm-700 mb-2">Shopping list is empty</h4>
              <p className="text-warm-500 text-sm">Add ingredients from any recipe</p>
            </div>
          ) : (
            <div className="space-y-2">
              {shoppingList.map((s, i) => (
                <div
                  key={i}
                  className={`shop-item ${s.checked ? "checked" : ""} flex items-center gap-3 p-3 rounded-xl hover:bg-warm-50 transition-all cursor-pointer`}
                  onClick={() => toggleShopItem(i)}
                >
                  <div
                    className={`w-6 h-6 rounded-md border-2 ${
                      s.checked ? "border-herb-400 bg-herb-400" : "border-warm-300"
                    } flex items-center justify-center shrink-0`}
                  >
                    {s.checked && <i className="fas fa-check text-white text-xs"></i>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-warm-800 truncate">{s.item}</p>
                    <p className="text-xs text-warm-400">
                      {s.amount} {s.unit} {s.recipe ? "— " + s.recipe : ""}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeShopItem(i);
                    }}
                    className="w-8 h-8 rounded-lg hover:bg-spice-50 flex items-center justify-center text-warm-300 hover:text-spice-500 transition-all"
                  >
                    <i className="fas fa-trash-can text-xs"></i>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-6 border-t border-warm-200">
          <div className="flex gap-3">
            <button
              onClick={clearShoppingList}
              className="flex-1 py-3 rounded-xl bg-spice-50 text-spice-500 font-semibold hover:bg-spice-100 transition-all"
            >
              Clear All
            </button>
            <button
              onClick={copyShoppingList}
              className="flex-1 py-3 rounded-xl bg-gradient-to-r from-warm-400 to-warm-500 text-white font-semibold shadow-lg shadow-warm-300/30 hover:scale-105 transition-all flex items-center justify-center gap-2"
            >
              <i className="fas fa-copy text-xs"></i> Copy List
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
