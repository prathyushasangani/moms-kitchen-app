"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Recipe } from "@/data/recipes";
import {
  ShopItem,
  ChatMessage,
  getUserDataFromDb,
  saveFavoritesToDb,
  saveShoppingListToDb,
  saveChatHistoryToDb,
  saveCustomRecipesToDb,
} from "@/lib/db";

interface AppContextType {
  favorites: number[];
  toggleFavorite: (id: number) => void;
  shoppingList: ShopItem[];
  addIngredientsToShop: (recipe: Recipe) => void;
  addMissingToShop: (recipe: Recipe, missingIngredients: string[]) => void;
  toggleShopItem: (index: number) => void;
  removeShopItem: (index: number) => void;
  clearShoppingList: () => void;
  toastMessage: { text: string; type: "info" | "success" | "error" } | null;
  showToast: (text: string, type?: "info" | "success" | "error") => void;
  chatMessages: ChatMessage[];
  setChatMessages: (messages: ChatMessage[]) => void;
  addChatMessage: (role: string, content: string) => void;
  customRecipes: Recipe[];
  addCustomRecipe: (recipe: Recipe) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [userId, setUserId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [shoppingList, setShoppingList] = useState<ShopItem[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [customRecipes, setCustomRecipes] = useState<Recipe[]>([]);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "info" | "success" | "error" } | null>(null);

  useEffect(() => {
    const initUser = async () => {
      let currentUserId = localStorage.getItem("momKitchenUserId");
      if (!currentUserId) {
        currentUserId = typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : "user_" + Math.random().toString(36).substring(2, 15);
        localStorage.setItem("momKitchenUserId", currentUserId);
      }
      setUserId(currentUserId);

      // Fetch from Firestore
      const dbData = await getUserDataFromDb(currentUserId);
      if (dbData) {
        if (dbData.favorites) setFavorites(dbData.favorites);
        if (dbData.shoppingList) setShoppingList(dbData.shoppingList);
        if (dbData.chatHistory) setChatMessages(dbData.chatHistory);
        if (dbData.customRecipes) setCustomRecipes(dbData.customRecipes);
      } else {
        // Migration of legacy data
        const savedFavs = localStorage.getItem("momKitchenFavs");
        let initialFavs: number[] = [];
        if (savedFavs) {
          try {
            initialFavs = JSON.parse(savedFavs);
            setFavorites(initialFavs);
            await saveFavoritesToDb(currentUserId, initialFavs);
          } catch (e) {
            console.error("Error migrating favorites", e);
          }
        }

        const savedShop = localStorage.getItem("momKitchenShop");
        let initialShop: ShopItem[] = [];
        if (savedShop) {
          try {
            initialShop = JSON.parse(savedShop);
            setShoppingList(initialShop);
            await saveShoppingListToDb(currentUserId, initialShop);
          } catch (e) {
            console.error("Error migrating shopping list", e);
          }
        }
      }
    };

    initUser();
  }, []);

  const saveFavorites = async (favs: number[]) => {
    setFavorites(favs);
    if (userId) {
      await saveFavoritesToDb(userId, favs);
    }
  };

  const saveShoppingList = async (list: ShopItem[]) => {
    setShoppingList(list);
    if (userId) {
      await saveShoppingListToDb(userId, list);
    }
  };

  const toggleFavorite = (id: number) => {
    if (favorites.includes(id)) {
      saveFavorites(favorites.filter((f) => f !== id));
      showToast("Removed from favorites", "info");
    } else {
      saveFavorites([...favorites, id]);
      showToast("Added to favorites ❤️", "success");
    }
  };

  const addIngredientsToShop = (recipe: Recipe) => {
    const newList = [...shoppingList];
    let added = 0;
    recipe.ingredients.forEach((ing) => {
      if (!newList.find((s) => s.item === ing.item)) {
        newList.push({ ...ing, checked: false, recipe: recipe.name });
        added++;
      }
    });
    saveShoppingList(newList);
    showToast(`${added} ingredients added to shopping list!`, "success");
  };

  const addMissingToShop = (recipe: Recipe, missingIngredients: string[]) => {
    const newList = [...shoppingList];
    recipe.ingredients.forEach((ing) => {
      if (missingIngredients.includes(ing.item) && !newList.find((s) => s.item === ing.item)) {
        newList.push({ ...ing, checked: false, recipe: recipe.name });
      }
    });
    saveShoppingList(newList);
    showToast(`Missing ingredients from ${recipe.name} added to shopping list!`, "success");
  };

  const toggleShopItem = (index: number) => {
    const newList = [...shoppingList];
    newList[index].checked = !newList[index].checked;
    saveShoppingList(newList);
  };

  const removeShopItem = (index: number) => {
    const newList = [...shoppingList];
    newList.splice(index, 1);
    saveShoppingList(newList);
  };

  const clearShoppingList = () => {
    saveShoppingList([]);
    showToast("Shopping list cleared", "info");
  };

  const addChatMessage = async (role: string, content: string) => {
    const newMsg = {
      id: Date.now().toString(),
      role,
      content,
    };
    const updatedHistory = [...chatMessages, newMsg];
    setChatMessages(updatedHistory);
    if (userId) {
      await saveChatHistoryToDb(userId, updatedHistory);
    }
  };

  const addCustomRecipe = async (recipe: Recipe) => {
    const updated = [...customRecipes, recipe];
    setCustomRecipes(updated);
    if (userId) {
      await saveCustomRecipesToDb(userId, updated);
    }
    showToast(`"${recipe.name}" added to collection!`, "success");
  };

  const setChatMessagesWrapper = async (messages: ChatMessage[]) => {
    setChatMessages(messages);
    if (userId) {
      await saveChatHistoryToDb(userId, messages);
    }
  };

  const showToast = (text: string, type: "info" | "success" | "error" = "info") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  return (
    <AppContext.Provider
      value={{
        favorites,
        toggleFavorite,
        shoppingList,
        addIngredientsToShop,
        addMissingToShop,
        toggleShopItem,
        removeShopItem,
        clearShoppingList,
        toastMessage,
        showToast,
        chatMessages,
        setChatMessages: setChatMessagesWrapper,
        addChatMessage,
        customRecipes,
        addCustomRecipe,
      }}
    >
      {children}
      {/* Global Toast */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[100] flex flex-col gap-3 animate-slideInRight">
          <div
            className={`toast flex items-center gap-3 px-5 py-3.5 rounded-2xl text-white shadow-xl max-w-sm ${
              toastMessage.type === "success"
                ? "bg-herb-500"
                : toastMessage.type === "error"
                ? "bg-spice-500"
                : "bg-warm-500"
            }`}
          >
            <i
              className={`fas ${
                toastMessage.type === "success"
                  ? "fa-check-circle"
                  : toastMessage.type === "error"
                  ? "fa-exclamation-circle"
                  : "fa-info-circle"
              }`}
            ></i>
            <span className="text-sm font-medium">{toastMessage.text}</span>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
};
