import { db } from "./firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

export interface ShopItem {
  item: string;
  amount: string;
  unit: string;
  checked: boolean;
  recipe?: string;
}

export interface ChatMessage {
  id: string;
  role: string;
  content: string;
}

export interface UserDbData {
  favorites?: number[];
  shoppingList?: ShopItem[];
  chatHistory?: ChatMessage[];
  customRecipes?: any[];
}

export async function getUserDataFromDb(userId: string): Promise<UserDbData | null> {
  try {
    const userDocRef = doc(db, "users", userId);
    const userDocSnap = await getDoc(userDocRef);
    if (userDocSnap.exists()) {
      return userDocSnap.data() as UserDbData;
    }
  } catch (error) {
    console.error("Error fetching user data from Firestore:", error);
  }
  return null;
}

export async function saveFavoritesToDb(userId: string, favorites: number[]) {
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, { favorites }, { merge: true });
  } catch (error) {
    console.error("Error saving favorites to Firestore:", error);
  }
}

export async function saveShoppingListToDb(userId: string, shoppingList: ShopItem[]) {
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, { shoppingList }, { merge: true });
  } catch (error) {
    console.error("Error saving shopping list to Firestore:", error);
  }
}

export async function saveCustomRecipesToDb(userId: string, customRecipes: any[]) {
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, { customRecipes }, { merge: true });
  } catch (error) {
    console.error("Error saving custom recipes to Firestore:", error);
  }
}

export async function saveChatHistoryToDb(userId: string, chatHistory: ChatMessage[]) {
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, { chatHistory }, { merge: true });
  } catch (error) {
    console.error("Error saving chat history to Firestore:", error);
  }
}

// ─── Meal Plan Types ───
export interface MealItem {
  name: string;
  emoji: string;
  time: string;
  description: string;
}

export interface DayPlan {
  breakfast: MealItem;
  lunch: MealItem;
  dinner: MealItem;
  snack: MealItem;
}

export interface MealPlanPreferences {
  dietType: 'veg' | 'non-veg' | 'flexitarian';
  allergies: string;
  people: number;
  skill: string;
  healthGoal: string;
  extraPrefs: string;
}

export interface WeeklyMealPlan {
  weekPlan: Record<string, DayPlan>;
  nutritionTips: string[];
  shoppingHighlights: string[];
  preferences: MealPlanPreferences;
  generatedAt: string;
}

export async function saveMealPlanToDb(userId: string, mealPlan: WeeklyMealPlan) {
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, { mealPlan }, { merge: true });
  } catch (error) {
    console.error("Error saving meal plan to Firestore:", error);
  }
}

export async function getMealPlanFromDb(userId: string): Promise<WeeklyMealPlan | null> {
  try {
    const userDocRef = doc(db, "users", userId);
    const snap = await getDoc(userDocRef);
    if (snap.exists() && snap.data().mealPlan) {
      return snap.data().mealPlan as WeeklyMealPlan;
    }
  } catch (error) {
    console.error("Error fetching meal plan from Firestore:", error);
  }
  return null;
}

