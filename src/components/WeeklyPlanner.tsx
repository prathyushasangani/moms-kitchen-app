"use client";
import React, { useState, useEffect } from "react";
import {
  WeeklyMealPlan,
  MealPlanPreferences,
  saveMealPlanToDb,
  getMealPlanFromDb,
} from "@/lib/db";
import { recipes } from "@/data/recipes";
import { useAppContext } from "@/context/AppContext";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const DAY_EMOJI: Record<string, string> = {
  Monday: "🌅", Tuesday: "☀️", Wednesday: "🌤️",
  Thursday: "⛅", Friday: "🎉", Saturday: "🌟", Sunday: "🙏"
};
const MEAL_COLORS: Record<string, string> = {
  breakfast: "from-yellow-400 to-amber-500",
  lunch: "from-orange-400 to-warm-500",
  dinner: "from-indigo-400 to-purple-500",
  snack: "from-green-400 to-teal-500",
};
const MEAL_ICONS: Record<string, string> = {
  breakfast: "fa-sun", lunch: "fa-bowl-food", dinner: "fa-moon", snack: "fa-cookie-bite"
};

type Step = "welcome" | "diet" | "allergies" | "details" | "generating" | "plan";

function getUserId(): string {
  if (typeof window === "undefined") return "anon";
  let id = localStorage.getItem("mkUserId");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("mkUserId", id); }
  return id;
}

export default function WeeklyPlanner() {
  const [step, setStep] = useState<Step>("welcome");
  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState("Monday");
  const [activeMealType, setActiveMealType] = useState<"all" | "breakfast" | "lunch" | "dinner" | "snack">("all");
  const [generatingMsg, setGeneratingMsg] = useState("Consulting our AI chef...");
  const [prefs, setPrefs] = useState<MealPlanPreferences>({
    dietType: "veg",
    allergies: "",
    people: 2,
    skill: "Intermediate",
    healthGoal: "Balanced nutrition",
    extraPrefs: "",
  });

  // YouTube modal states for Weekly Planner recipes
  const [showYouTubeModal, setShowYouTubeModal] = useState(false);
  const [youtubeMeal, setYoutubeMeal] = useState<any | null>(null);

  // App context hooks
  const { favorites, toggleFavorite, addIngredientsToShop, showToast } = useAppContext();

  // Meal Recipe Detail Modal states
  const [selectedMealRecipe, setSelectedMealRecipe] = useState<any | null>(null);
  const [mealRecipeLoading, setMealRecipeLoading] = useState(false);
  const [mealServings, setMealServings] = useState(4);

  const handleMealClick = async (meal: any, category: string) => {
    // 1. Check if it matches a static recipe in recipes.ts
    const match = recipes.find(r => 
      r.name.toLowerCase() === meal.name.toLowerCase() ||
      r.name.toLowerCase().includes(meal.name.toLowerCase()) ||
      meal.name.toLowerCase().includes(r.name.toLowerCase())
    );
    
    if (match) {
      setSelectedMealRecipe({
        ...match,
        isStatic: true
      });
      setMealServings(match.servings);
      return;
    }
    
    // 2. Otherwise, open and load details dynamically with AI!
    const tempRecipe = {
      name: meal.name,
      emoji: meal.emoji || "🍛",
      description: meal.description,
      category: category,
      time: meal.time || "25 min",
      difficulty: "Medium",
      color: MEAL_COLORS[category] || "from-warm-400 to-warm-600",
      ingredients: [] as any[],
      steps: [] as string[],
      proTip: "",
      servings: 4,
      isStatic: false
    };
    
    setSelectedMealRecipe(tempRecipe);
    setMealServings(4);
    setMealRecipeLoading(true);
    
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Create an authentic recipe details for this dish: "${meal.name}" (${meal.description}).

You MUST return the recipe in valid JSON format ONLY. Do not include any conversational text before or after the JSON. Do not wrap the JSON in markdown code blocks like \`\`\`json. Just return a single clean JSON string.

JSON Structure:
{
  "difficulty": "Easy | Medium | Hard",
  "ingredients": [
    { "item": "ingredient name", "amount": "quantity", "unit": "unit (e.g. cup, tsp, pieces)" }
  ],
  "steps": [
    "Step 1 description...",
    "Step 2 description..."
  ],
  "proTip": "A grandmotherly secret cooking tip from Mom to make it taste authentic."
}`
            }
          ]
        })
      });
      
      const data = await response.json();
      if (data.choices && data.choices.length > 0) {
        let rawText = data.choices[0].message.content;
        if (rawText.includes("```")) {
          rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        }
        const parsed = JSON.parse(rawText);
        
        setSelectedMealRecipe((prev: any) => {
          if (!prev || prev.name !== meal.name) return prev;
          return {
            ...prev,
            difficulty: parsed.difficulty || "Medium",
            ingredients: parsed.ingredients || [],
            steps: parsed.steps || [],
            proTip: parsed.proTip || "",
          };
        });
      }
    } catch (error) {
      console.error("Error loading recipe details from AI:", error);
    } finally {
      setMealRecipeLoading(false);
    }
  };

  // Load existing plan on mount
  useEffect(() => {
    (async () => {
      const userId = getUserId();
      const saved = await getMealPlanFromDb(userId);
      if (saved) {
        setMealPlan(saved);
        setStep("plan");
      }
      setLoading(false);
    })();
  }, []);

  // Rotating loading messages
  useEffect(() => {
    if (step !== "generating") return;
    const msgs = [
      "Consulting our AI chef... 👩‍🍳",
      "Balancing nutrition for you... 🥗",
      "Picking the best recipes... 🍛",
      "Almost ready, adding love... ❤️",
    ];
    let i = 0;
    const interval = setInterval(() => {
      i = (i + 1) % msgs.length;
      setGeneratingMsg(msgs[i]);
    }, 1800);
    return () => clearInterval(interval);
  }, [step]);

  const generatePlan = async () => {
    setStep("generating");
    try {
      const res = await fetch("/api/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: prefs }),
      });
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      const fullPlan: WeeklyMealPlan = {
        ...data,
        preferences: prefs,
        generatedAt: new Date().toISOString(),
      };
      setMealPlan(fullPlan);
      const userId = getUserId();
      await saveMealPlanToDb(userId, fullPlan);
      setStep("plan");
    } catch (e) {
      console.error(e);
      setStep("details");
      alert("Failed to generate meal plan. Please try again.");
    }
  };

  const resetPlan = async () => {
    setStep("welcome");
    setMealPlan(null);
    setPrefs({ dietType: "veg", allergies: "", people: 2, skill: "Intermediate", healthGoal: "Balanced nutrition", extraPrefs: "" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] flex items-center justify-center mx-auto mb-4 animate-pulse">
            <i className="fas fa-calendar-week text-white text-2xl"></i>
          </div>
          <p className="text-[#B35C00]">Loading your plan...</p>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════ WELCOME SCREEN ═══════════════════════════
  if (step === "welcome") {
    return (
      <div className="max-w-2xl mx-auto text-center py-8">
        <div className="mb-8 animate-fadeInUp">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#FFA64D] via-[#FF8C1A] to-[#E53E3E] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-[#FFA64D]/40">
            <i className="fas fa-calendar-week text-white text-4xl"></i>
          </div>
          <h2 className="font-display text-4xl font-bold text-[#4D2800] mb-4">
            AI Weekly Meal Planner
          </h2>
          <p className="text-[#B35C00] text-lg leading-relaxed mb-8">
            Let our AI create a personalized 7-day meal plan just for you — tailored to your diet, allergies, and preferences. Saved to your account.
          </p>
          <div className="grid grid-cols-3 gap-4 mb-10">
            {[
              { icon: "fa-leaf", label: "Veg & Non-Veg", color: "text-green-600 bg-green-50" },
              { icon: "fa-shield-halved", label: "Allergy Safe", color: "text-blue-600 bg-blue-50" },
              { icon: "fa-cloud-arrow-up", label: "Firebase Saved", color: "text-purple-600 bg-purple-50" },
            ].map(({ icon, label, color }) => (
              <div key={label} className={`p-4 rounded-2xl ${color} flex flex-col items-center gap-2`}>
                <i className={`fas ${icon} text-2xl`}></i>
                <p className="text-sm font-semibold">{label}</p>
              </div>
            ))}
          </div>
          <button
            onClick={() => setStep("diet")}
            className="px-10 py-4 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-bold text-lg shadow-xl shadow-[#FFA64D]/30 hover:scale-105 hover:shadow-[#FF8C1A]/50 transition-all flex items-center gap-3 mx-auto"
          >
            <i className="fas fa-wand-magic-sparkles"></i>
            Create My Meal Plan
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════ DIET STEP ═══════════════════════════════
  if (step === "diet") {
    return (
      <div className="max-w-xl mx-auto py-6 animate-fadeInUp">
        <StepIndicator current={1} total={3} />
        <h2 className="font-display text-3xl font-bold text-[#4D2800] mb-2 text-center">
          What&apos;s your diet preference?
        </h2>
        <p className="text-[#B35C00] text-center mb-8">We&apos;ll customize your meals accordingly</p>
        <div className="grid gap-4 mb-8">
          {([
            { value: "veg", emoji: "🥗", label: "Pure Vegetarian", desc: "No meat, fish, or eggs. Includes dairy & paneer.", color: "border-green-400 bg-green-50" },
            { value: "non-veg", emoji: "🍗", label: "Non-Vegetarian", desc: "Includes chicken, fish, eggs & vegetarian options.", color: "border-orange-400 bg-orange-50" },
            { value: "flexitarian", emoji: "🥙", label: "Flexitarian", desc: "Mostly veg with occasional chicken or eggs.", color: "border-blue-400 bg-blue-50" },
          ] as const).map(({ value, emoji, label, desc, color }) => (
            <button
              key={value}
              onClick={() => { setPrefs(p => ({ ...p, dietType: value })); setStep("allergies"); }}
              className={`p-5 rounded-2xl border-2 text-left transition-all hover:scale-[1.02] ${prefs.dietType === value ? color + ' shadow-md' : 'border-[#FFDDB3] bg-white hover:border-[#FFA64D]'}`}
            >
              <div className="flex items-center gap-4">
                <span className="text-4xl">{emoji}</span>
                <div>
                  <p className="font-bold text-[#4D2800] text-lg">{label}</p>
                  <p className="text-[#B35C00] text-sm">{desc}</p>
                </div>
                <i className="fas fa-arrow-right ml-auto text-[#FFA64D]"></i>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════ ALLERGIES STEP ═══════════════════════════
  if (step === "allergies") {
    const commonAllergies = ["Nuts", "Dairy", "Gluten", "Soy", "Shellfish", "Eggs", "Spicy Food", "Onion", "Garlic"];
    const selectedAllergies = prefs.allergies ? prefs.allergies.split(", ").filter(Boolean) : [];

    const toggleAllergy = (item: string) => {
      const current = new Set(selectedAllergies);
      if (current.has(item)) current.delete(item); else current.add(item);
      setPrefs(p => ({ ...p, allergies: Array.from(current).join(", ") }));
    };

    return (
      <div className="max-w-xl mx-auto py-6 animate-fadeInUp">
        <StepIndicator current={2} total={3} />
        <h2 className="font-display text-3xl font-bold text-[#4D2800] mb-2 text-center">
          Any allergies or restrictions?
        </h2>
        <p className="text-[#B35C00] text-center mb-6">Select all that apply — we&apos;ll keep you safe</p>
        <div className="flex flex-wrap gap-3 mb-6">
          {commonAllergies.map(a => (
            <button
              key={a}
              onClick={() => toggleAllergy(a)}
              className={`px-4 py-2 rounded-xl border-2 font-medium text-sm transition-all ${selectedAllergies.includes(a) ? 'bg-red-100 border-red-400 text-red-700' : 'border-[#FFDDB3] text-[#804200] hover:border-[#FFA64D]'}`}
            >
              {selectedAllergies.includes(a) && <i className="fas fa-times mr-1 text-xs"></i>}
              {a}
            </button>
          ))}
        </div>
        <div className="mb-6">
          <label className="block text-sm font-semibold text-[#4D2800] mb-2">Other restrictions (type here):</label>
          <input
            type="text"
            value={prefs.allergies}
            onChange={e => setPrefs(p => ({ ...p, allergies: e.target.value }))}
            placeholder="e.g. No brinjal, low oil, no coconut..."
            className="w-full px-4 py-3 rounded-xl border-2 border-[#FFDDB3] focus:border-[#FFA64D] focus:ring-2 focus:ring-[#FFEFD6] outline-none text-[#4D2800] text-sm"
          />
        </div>
        <div className="flex gap-3">
          <button onClick={() => setStep("diet")} className="px-6 py-3 rounded-xl border-2 border-[#FFDDB3] text-[#804200] font-medium hover:border-[#FFA64D] transition-all">
            <i className="fas fa-arrow-left mr-2"></i>Back
          </button>
          <button
            onClick={() => setStep("details")}
            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg hover:scale-[1.02] transition-all"
          >
            {selectedAllergies.length === 0 ? "No allergies, continue" : `Continue with ${selectedAllergies.length} restriction${selectedAllergies.length > 1 ? 's' : ''}`}
            <i className="fas fa-arrow-right ml-2"></i>
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════ DETAILS STEP ═══════════════════════════
  if (step === "details") {
    const selectedGoals = prefs.healthGoal ? prefs.healthGoal.split(", ").filter(Boolean) : [];
    
    const toggleGoal = (val: string) => {
      const current = new Set(selectedGoals);
      if (current.has(val)) {
        current.delete(val);
      } else {
        current.add(val);
      }
      setPrefs(p => ({ ...p, healthGoal: Array.from(current).join(", ") }));
    };

    return (
      <div className="max-w-xl mx-auto py-6 animate-fadeInUp">
        <StepIndicator current={3} total={3} />
        <h2 className="font-display text-3xl font-bold text-[#4D2800] mb-2 text-center">
          A few more details
        </h2>
        <p className="text-[#B35C00] text-center mb-8">Help us make it perfect for you</p>
        <div className="space-y-5 mb-8">
          {/* People */}
          <div>
            <label className="block text-sm font-semibold text-[#4D2800] mb-2">
              <i className="fas fa-users text-[#FFA64D] mr-2"></i>Number of people
            </label>
            <div className="flex items-center gap-4 bg-[#FFF8F0] rounded-xl p-4 border border-[#FFDDB3]">
              <button onClick={() => setPrefs(p => ({ ...p, people: Math.max(1, p.people - 1) }))} className="w-8 h-8 rounded-lg bg-white border border-[#FFDDB3] flex items-center justify-center hover:border-[#FFA64D] transition-all">
                <i className="fas fa-minus text-[#804200] text-xs"></i>
              </button>
              <span className="font-display text-2xl font-bold text-[#4D2800] w-8 text-center">{prefs.people}</span>
              <button onClick={() => setPrefs(p => ({ ...p, people: Math.min(10, p.people + 1) }))} className="w-8 h-8 rounded-lg bg-white border border-[#FFDDB3] flex items-center justify-center hover:border-[#FFA64D] transition-all">
                <i className="fas fa-plus text-[#804200] text-xs"></i>
              </button>
              <span className="text-[#B35C00] text-sm ml-2">person{prefs.people > 1 ? 's' : ''}</span>
            </div>
          </div>
          {/* Skill */}
          <div>
            <label className="block text-sm font-semibold text-[#4D2800] mb-2">
              <i className="fas fa-fire text-[#FFA64D] mr-2"></i>Cooking skill level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
              {(["Beginner", "Intermediate", "Expert"] as const).map(level => (
                <button
                  key={level}
                  onClick={() => setPrefs(p => ({ ...p, skill: level }))}
                  className={`py-2.5 rounded-xl border-2 text-sm font-semibold transition-all cursor-pointer ${prefs.skill === level ? 'border-[#FFA64D] bg-[#FFF8F0] text-[#804200]' : 'border-[#FFDDB3] text-[#B35C00] hover:border-[#FFA64D]'}`}
                >
                  {level === "Beginner" ? "🌱 " : level === "Intermediate" ? "🔥 " : "👨‍🍳 "}{level}
                </button>
              ))}
            </div>
          </div>
          {/* Health Goal */}
          <div>
            <label className="block text-sm font-semibold text-[#4D2800] mb-2">
              <i className="fas fa-heart-pulse text-[#FFA64D] mr-2"></i>Health goal
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
              {[
                { val: "Balanced nutrition", icon: "⚖️" },
                { val: "Weight loss", icon: "📉" },
                { val: "High protein", icon: "💪" },
                { val: "Diabetic friendly", icon: "🩺" },
              ].map(({ val, icon }) => {
                const isSelected = selectedGoals.includes(val);
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => toggleGoal(val)}
                    className={`py-3 px-4 rounded-xl border-2 text-sm font-medium text-left transition-all cursor-pointer ${
                      isSelected 
                        ? 'border-[#FFA64D] bg-[#FFF8F0] text-[#804200] font-bold shadow-sm' 
                        : 'border-[#FFDDB3] bg-white text-[#B35C00] hover:border-[#FFA64D]'
                    }`}
                  >
                    {icon} {val}
                  </button>
                );
              })}
            </div>
          </div>
          {/* Extra prefs */}
          <div>
            <label className="block text-sm font-semibold text-[#4D2800] mb-2">
              <i className="fas fa-comment text-[#FFA64D] mr-2"></i>Anything else? (optional)
            </label>
            <textarea
              value={prefs.extraPrefs}
              onChange={e => setPrefs(p => ({ ...p, extraPrefs: e.target.value }))}
              placeholder="e.g. I love South Indian food, prefer light dinners, no desserts..."
              rows={3}
              className="w-full px-4 py-3 rounded-xl border-2 border-[#FFDDB3] focus:border-[#FFA64D] focus:ring-2 focus:ring-[#FFEFD6] outline-none text-[#4D2800] text-sm resize-none"
            />
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setStep("allergies")} className="px-6 py-3 rounded-xl border-2 border-[#FFDDB3] text-[#804200] font-medium hover:border-[#FFA64D] transition-all">
            <i className="fas fa-arrow-left mr-2"></i>Back
          </button>
          <button
            onClick={generatePlan}
            className="flex-1 py-4 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-bold text-lg shadow-xl shadow-[#FFA64D]/30 hover:scale-[1.02] transition-all flex items-center justify-center gap-3"
          >
            <i className="fas fa-wand-magic-sparkles"></i>
            Generate My Week Plan!
          </button>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════ GENERATING SCREEN ═══════════════════════
  if (step === "generating") {
    return (
      <div className="max-w-md mx-auto text-center py-16 animate-fadeInUp">
        <div className="relative w-28 h-28 mx-auto mb-8">
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] animate-ping opacity-30"></div>
          <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] flex items-center justify-center shadow-2xl shadow-[#FFA64D]/40">
            <i className="fas fa-robot text-white text-5xl"></i>
          </div>
        </div>
        <h2 className="font-display text-3xl font-bold text-[#4D2800] mb-3">AI is working...</h2>
        <p className="text-[#B35C00] text-lg mb-8 transition-all">{generatingMsg}</p>
        <div className="flex justify-center gap-2">
          {[0, 1, 2, 3, 4, 5, 6].map(i => (
            <div
              key={i}
              className="w-2 h-2 rounded-full bg-[#FFA64D] animate-bounce"
              style={{ animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>
        <p className="text-[#B35C00]/60 text-sm mt-8">Creating your personalized 7-day plan...</p>
      </div>
    );
  }

  // ═══════════════════════════════ PLAN VIEW ════════════════════════════════
  if (step === "plan" && mealPlan) {
    const dayPlan = mealPlan.weekPlan[activeDay];
    const mealTypes: Array<"breakfast" | "lunch" | "dinner" | "snack"> = ["breakfast", "lunch", "dinner", "snack"];
    const displayMeals = activeMealType === "all" ? mealTypes : [activeMealType];
    const dietBadge = mealPlan.preferences.dietType === "veg" ? { label: "🥗 Vegetarian", cls: "bg-green-100 text-green-700" }
      : mealPlan.preferences.dietType === "non-veg" ? { label: "🍗 Non-Veg", cls: "bg-orange-100 text-orange-700" }
      : { label: "🥙 Flexitarian", cls: "bg-blue-100 text-blue-700" };

    return (
      <div className="animate-fadeInUp">
        {/* Header strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${dietBadge.cls}`}>{dietBadge.label}</span>
              {mealPlan.preferences.allergies && (
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                  <i className="fas fa-shield-halved mr-1"></i>Avoiding: {mealPlan.preferences.allergies}
                </span>
              )}
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                <i className="fas fa-users mr-1"></i>{mealPlan.preferences.people} people
              </span>
            </div>
            <p className="text-xs text-[#B35C00]">
              Generated {new Date(mealPlan.generatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
          <button
            onClick={resetPlan}
            className="px-4 py-2 rounded-xl border-2 border-[#FFDDB3] text-[#804200] text-sm font-medium hover:border-[#FFA64D] hover:bg-[#FFF8F0] transition-all flex items-center gap-2"
          >
            <i className="fas fa-rotate text-[#FFA64D]"></i>
            Regenerate Plan
          </button>
        </div>

        {/* Day selector */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-none">
          {DAYS.map(day => (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`shrink-0 flex flex-col items-center px-4 py-3 rounded-2xl border-2 transition-all ${activeDay === day ? 'bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] border-transparent text-white shadow-lg shadow-[#FFA64D]/30' : 'border-[#FFDDB3] text-[#804200] hover:border-[#FFA64D] bg-white'}`}
            >
              <span className="text-lg mb-1">{DAY_EMOJI[day]}</span>
              <span className="text-xs font-bold">{day.slice(0, 3)}</span>
            </button>
          ))}
        </div>

        {/* Meal type filter */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {(["all", "breakfast", "lunch", "dinner", "snack"] as const).map(type => (
            <button
              key={type}
              onClick={() => setActiveMealType(type)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all capitalize ${activeMealType === type ? 'bg-[#4D2800] border-[#4D2800] text-white' : 'border-[#FFDDB3] text-[#804200] hover:border-[#4D2800]'}`}
            >
              {type === "all" ? "All Meals" : <><i className={`fas ${MEAL_ICONS[type]} mr-1.5 text-xs`}></i>{type}</>}
            </button>
          ))}
        </div>

        {/* Selected day meals */}
        {dayPlan ? (
          <div className="grid sm:grid-cols-2 gap-5 mb-10">
            {displayMeals.map(mealType => {
              const meal = dayPlan[mealType];
              if (!meal) return null;
              return (
                <div 
                  key={mealType} 
                  onClick={() => handleMealClick(meal, mealType)}
                  className="bg-white rounded-2xl overflow-hidden border border-[#FFEFD6] shadow-sm hover:shadow-md transition-all group flex flex-col justify-between h-full cursor-pointer"
                >
                  <div>
                    <div className={`bg-gradient-to-r ${MEAL_COLORS[mealType]} p-4 flex items-center justify-between`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
                          <i className={`fas ${MEAL_ICONS[mealType]} text-white`}></i>
                        </div>
                        <div>
                          <p className="text-white/80 text-xs font-semibold uppercase tracking-wider capitalize">{mealType}</p>
                          <p className="text-white/60 text-xs"><i className="far fa-clock mr-1"></i>{meal.time}</p>
                        </div>
                      </div>
                      <span className="text-4xl group-hover:scale-110 transition-transform">{meal.emoji}</span>
                    </div>
                    <div className="p-4">
                      <h4 className="font-display font-bold text-[#4D2800] text-lg mb-1">{meal.name}</h4>
                      <p className="text-[#B35C00] text-sm leading-relaxed">{meal.description}</p>
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); setYoutubeMeal(meal); setShowYouTubeModal(true); }}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-all group-hover:bg-red-700 mt-auto cursor-pointer"
                  >
                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                    Watch Recipe on YouTube
                    <i className="fas fa-language text-white/80 text-xs"></i>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-[#B35C00]">
            <i className="fas fa-exclamation-circle text-4xl mb-3 block text-[#FFA64D]"></i>
            No plan data for {activeDay}. Try regenerating.
          </div>
        )}

        {/* Week Overview Grid (compact view of all days) */}
        <div className="mb-10">
          <h3 className="font-display text-xl font-bold text-[#4D2800] mb-4 flex items-center gap-2">
            <i className="fas fa-table-cells text-[#FFA64D]"></i> Week at a Glance
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-[#FFEFD6]">
            <table className="w-full min-w-[700px] bg-white">
              <thead>
                <tr className="bg-[#FFF8F0]">
                  <th className="py-3 px-4 text-left text-xs font-bold text-[#B35C00] uppercase tracking-wider w-24">Day</th>
                  {mealTypes.map(m => (
                    <th key={m} className="py-3 px-4 text-left text-xs font-bold text-[#B35C00] uppercase tracking-wider capitalize">
                      <i className={`fas ${MEAL_ICONS[m]} mr-1 text-[#FFA64D]`}></i>{m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((day, i) => {
                  const dp = mealPlan.weekPlan[day];
                  return (
                    <tr
                      key={day}
                      onClick={() => setActiveDay(day)}
                      className={`border-t border-[#FFEFD6] cursor-pointer transition-all hover:bg-[#FFF8F0] ${activeDay === day ? 'bg-[#FFEFD6]' : i % 2 === 0 ? 'bg-white' : 'bg-[#FFFDF7]'}`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span>{DAY_EMOJI[day]}</span>
                          <span className="font-semibold text-[#4D2800] text-sm">{day.slice(0, 3)}</span>
                        </div>
                      </td>
                      {mealTypes.map(m => (
                        <td key={m} className="py-3 px-4">
                          {dp?.[m] ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-lg">{dp[m].emoji}</span>
                              <span className="text-xs text-[#804200] font-medium line-clamp-1">{dp[m].name}</span>
                            </div>
                          ) : <span className="text-[#FFDDB3] text-xs">—</span>}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Nutrition Tips & Shopping */}
        <div className="grid sm:grid-cols-2 gap-6">
          {mealPlan.nutritionTips?.length > 0 && (
            <div className="bg-gradient-to-br from-green-50 to-teal-50 rounded-2xl p-6 border border-green-200">
              <h3 className="font-display text-lg font-bold text-green-800 mb-4 flex items-center gap-2">
                <i className="fas fa-leaf text-green-600"></i> Nutrition Tips
              </h3>
              <ul className="space-y-2">
                {mealPlan.nutritionTips.map((tip, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-green-800">
                    <span className="w-5 h-5 rounded-full bg-green-200 text-green-700 flex items-center justify-center shrink-0 text-xs font-bold mt-0.5">{i + 1}</span>
                    {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {mealPlan.shoppingHighlights?.length > 0 && (
            <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 border border-orange-200">
              <h3 className="font-display text-lg font-bold text-orange-800 mb-4 flex items-center gap-2">
                <i className="fas fa-cart-shopping text-orange-600"></i> Key Ingredients to Buy
              </h3>
              <div className="flex flex-wrap gap-2">
                {mealPlan.shoppingHighlights.map((item, i) => (
                  <span key={i} className="px-3 py-1.5 rounded-lg bg-white border border-orange-200 text-orange-800 text-sm font-medium">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Weekly Meal Recipe Detail Modal */}
        {selectedMealRecipe && (
          <div className="fixed inset-0 z-[80] flex">
            <div className="modal-overlay absolute inset-0" onClick={() => setSelectedMealRecipe(null)}></div>
            <div className="absolute inset-2 sm:inset-4 md:inset-8 lg:inset-y-8 lg:inset-x-[10%] xl:inset-x-[15%] bg-[#FFF8F0] rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-scaleIn z-10">
              <div className="overflow-y-auto flex-1">
                {/* Hero */}
                <div className={`relative h-56 sm:h-64 bg-gradient-to-br ${selectedMealRecipe.color} flex items-center justify-center`}>
                  <span className="text-8xl sm:text-9xl">{selectedMealRecipe.emoji}</span>
                  <button onClick={() => setSelectedMealRecipe(null)} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all cursor-pointer">
                    <i className="fas fa-times text-[#804200]"></i>
                  </button>
                  <button 
                    onClick={() => {
                      if (selectedMealRecipe.isStatic) {
                        toggleFavorite(selectedMealRecipe.id);
                      } else {
                        showToast("Favorites only supported for preloaded kitchen recipes!", "info");
                      }
                    }} 
                    className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all cursor-pointer"
                  >
                    <i className={`${(selectedMealRecipe.isStatic && favorites.includes(selectedMealRecipe.id)) ? 'fas' : 'far'} fa-heart ${(selectedMealRecipe.isStatic && favorites.includes(selectedMealRecipe.id)) ? 'text-[#E53E3E]' : 'text-[#FFA64D]'}`}></i>
                  </button>
                </div>
                
                <div className="p-6 sm:p-8 max-w-3xl mx-auto text-left">
                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="far fa-clock mr-1"></i>{selectedMealRecipe.time}</span>
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="fas fa-users mr-1 text-xs"></i>{mealServings} servings</span>
                    <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${selectedMealRecipe.difficulty === 'Easy' ? 'bg-[#C6F6D5] text-[#276749]' : selectedMealRecipe.difficulty === 'Hard' ? 'bg-[#FED7D7] text-[#9B2C2C]' : 'bg-[#FFEFD6] text-[#B35C00]'}`}>{selectedMealRecipe.difficulty}</span>
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold capitalize">{selectedMealRecipe.category}</span>
                    {selectedMealRecipe.region && (
                      <span className="px-3 py-1 rounded-lg bg-[#EDF2FF] text-[#4C51BF] text-sm font-semibold">
                        <i className="fas fa-map-pin mr-1"></i>{selectedMealRecipe.region}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4D2800] mb-3">{selectedMealRecipe.name}</h2>
                  <p className="text-[#B35C00] text-lg mb-8 leading-relaxed">{selectedMealRecipe.description}</p>

                  {mealRecipeLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                      <div className="w-12 h-12 border-4 border-[#FFA64D]/30 border-t-[#FF8C1A] rounded-full animate-spin mb-4"></div>
                      <p className="text-[#804200] font-medium animate-pulse">Mom's chef is getting the ingredients and steps ready...</p>
                      <p className="text-xs text-[#FFA64D] mt-2">Creating the perfect authentic recipe using AI...</p>
                    </div>
                  ) : (
                    <>
                      {/* Servings Adjuster */}
                      <div className="bg-[#FFF8F0] rounded-2xl p-5 mb-8 border border-[#FFEFD6]">
                        <div className="flex items-center justify-between mb-3">
                          <label className="font-semibold text-[#4D2800] flex items-center gap-2"><i className="fas fa-scale-balanced text-[#FFA64D]"></i> Adjust Servings</label>
                          <span className="font-display text-2xl font-bold text-[#E67500]">{mealServings}</span>
                        </div>
                        <input type="range" min="1" max="20" value={mealServings} onChange={e => setMealServings(parseInt(e.target.value))} className="w-full cursor-pointer"/>
                        <div className="flex justify-between text-xs text-[#FFA64D] mt-1"><span>1</span><span>20</span></div>
                      </div>

                      {/* Ingredients */}
                      <div className="mb-8">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-display text-xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-carrot text-[#FFA64D]"></i> Ingredients</h3>
                          <button onClick={() => addIngredientsToShop(selectedMealRecipe)} className="px-4 py-2 rounded-xl bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold hover:bg-[#FFDDB3] transition-all flex items-center gap-2 cursor-pointer">
                            <i className="fas fa-cart-plus text-xs"></i> Add to Shopping List
                          </button>
                        </div>
                        <div className="space-y-2">
                          {selectedMealRecipe.ingredients?.map((ing: any, idx: number) => {
                            const ratio = mealServings / (selectedMealRecipe.isStatic ? selectedMealRecipe.servings : 4);
                            const amt = parseFloat(ing.amount);
                            const adjustedAmount = !isNaN(amt) ? (amt * ratio).toFixed(amt * ratio % 1 === 0 ? 0 : 1) : ing.amount;
                            return (
                              <IngredientRow key={idx} amount={adjustedAmount} unit={ing.unit} item={ing.item} />
                            );
                          })}
                        </div>
                      </div>

                      {/* Steps */}
                      <div className="mb-8">
                        <h3 className="font-display text-xl font-bold text-[#4D2800] mb-4 flex items-center gap-2"><i className="fas fa-list-ol text-[#FFA64D]"></i> Instructions</h3>
                        <div className="space-y-4">
                          {selectedMealRecipe.steps?.map((step: string, idx: number) => (
                            <div key={idx} className="flex gap-4 p-4 rounded-xl bg-white border border-[#FFEFD6] hover:shadow-sm transition-all">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] text-white flex items-center justify-center shrink-0 text-sm font-bold">{idx + 1}</div>
                              <p className="text-[#804200] leading-relaxed pt-1">{step}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Mom's Pro Tip */}
                      {selectedMealRecipe.proTip && (
                        <div className="bg-[#E6FFFA] border border-[#B2F5EA] rounded-2xl p-6 mb-8 flex gap-4 items-start animate-fadeIn">
                          <span className="text-3xl">💡</span>
                          <div>
                            <h4 className="font-display font-bold text-[#234E52] mb-1">Mom's Pro-Tip</h4>
                            <p className="text-[#2C7A7B] text-sm leading-relaxed">{selectedMealRecipe.proTip}</p>
                          </div>
                        </div>
                      )}

                      {/* Actions */}
                      <div className="flex flex-wrap gap-3 pt-4 border-t border-[#FFEFD6]">
                        <button 
                          onClick={() => { setYoutubeMeal(selectedMealRecipe); setShowYouTubeModal(true); }}
                          className="px-6 py-3 rounded-2xl bg-red-600 text-white font-semibold hover:bg-red-700 hover:scale-105 transition-all flex items-center gap-2 shadow-md cursor-pointer animate-pulse-glow"
                        >
                          <i className="fab fa-youtube text-lg"></i> Watch on YouTube
                        </button>
                        <button 
                          onClick={() => { addIngredientsToShop(selectedMealRecipe); }} 
                          className="px-6 py-3 rounded-2xl bg-white border-2 border-[#FFDDB3] text-[#804200] font-semibold hover:border-[#FFA64D] hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <i className="fas fa-shopping-basket text-[#FFA64D]"></i> Shopping List
                        </button>
                        <button 
                          onClick={() => setSelectedMealRecipe(null)} 
                          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                        >
                          <i className="fas fa-check"></i> Done
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* YouTube Language Modal */}
        {showYouTubeModal && youtubeMeal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowYouTubeModal(false)}></div>
            <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden w-full max-w-md animate-scaleIn text-left">
              {/* Header */}
              <div className="bg-gradient-to-r from-red-600 to-red-800 p-6 text-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-2xl">
                      {youtubeMeal.emoji || "🍛"}
                    </div>
                    <div>
                      <p className="text-red-200 text-xs font-medium uppercase tracking-wider">Watch on YouTube</p>
                      <h3 className="font-bold text-lg leading-tight">{youtubeMeal.name}</h3>
                    </div>
                  </div>
                  <button onClick={() => setShowYouTubeModal(false)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all cursor-pointer">
                    <i className="fas fa-times text-sm"></i>
                  </button>
                </div>
                <p className="text-red-200 text-sm">Choose your preferred language to find the best tutorial videos.</p>
              </div>

              {/* Language Options */}
              <div className="p-6">
                <p className="text-[#4D2800] font-semibold mb-4 text-sm">🌐 Select Language</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { lang: 'English',   flag: '🇬🇧', query: `${youtubeMeal.name} English recipe` },
                    { lang: 'Hindi',     flag: '🇮🇳', query: `${youtubeMeal.name} Hindi recipe` },
                    { lang: 'Telugu',    flag: '🌺', query: `${youtubeMeal.name} Telugu lo` },
                    { lang: 'Tamil',     flag: '🌸', query: `${youtubeMeal.name} Tamil recipe` },
                    { lang: 'Malayalam', flag: '🌴', query: `${youtubeMeal.name} Malayalam recipe` },
                    { lang: 'Kannada',   flag: '🌻', query: `${youtubeMeal.name} Kannada recipe` },
                    { lang: 'Bengali',   flag: '🌷', query: `${youtubeMeal.name} Bengali recipe` },
                    { lang: 'Marathi',   flag: '🌼', query: `${youtubeMeal.name} Marathi recipe` },
                  ].map(({ lang, flag, query }) => (
                    <button
                      key={lang}
                      onClick={() => {
                        const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
                        window.open(url, '_blank');
                        setShowYouTubeModal(false);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl border-2 border-[#FFEFD6] hover:border-red-400 hover:bg-red-50 transition-all group text-left cursor-pointer"
                    >
                      <span className="text-xl">{flag}</span>
                      <div>
                        <p className="text-[#4D2800] font-semibold text-sm group-hover:text-red-700 transition-colors">{lang}</p>
                        <p className="text-[#B35C00] text-xs">Search</p>
                      </div>
                      <i className="fas fa-external-link-alt text-[#FFA64D] text-xs ml-auto group-hover:text-red-500 transition-colors"></i>
                    </button>
                  ))}
                </div>

                <div className="mt-4 pt-4 border-t border-[#FFEFD6]">
                  <p className="text-xs text-[#B35C00] mb-2">Or search with a custom term:</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      defaultValue={youtubeMeal.name}
                      id="yt-custom-search-planner"
                      className="flex-1 px-3 py-2 rounded-xl border-2 border-[#FFDDB3] text-[#4D2800] text-sm focus:outline-none focus:border-red-400"
                    />
                    <button
                      onClick={() => {
                        const input = (document.getElementById('yt-custom-search-planner') as HTMLInputElement)?.value;
                        if (input) {
                          window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(input + ' recipe')}`, '_blank');
                          setShowYouTubeModal(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <i className="fab fa-youtube"></i> Go
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

// Step progress indicator
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {Array.from({ length: total }, (_, i) => (
        <React.Fragment key={i}>
          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${i + 1 <= current ? 'bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] text-white shadow-md' : 'bg-[#FFEFD6] text-[#B35C00]'}`}>
            {i + 1 < current ? <i className="fas fa-check text-xs"></i> : i + 1}
          </div>
          {i < total - 1 && <div className={`h-0.5 w-6 sm:w-12 rounded-full transition-all ${i + 1 < current ? 'bg-[#FFA64D]' : 'bg-[#FFDDB3]'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

// Ingredient row with check-off
function IngredientRow({ amount, unit, item }: { amount: string; unit: string; item: string }) {
  const [checked, setChecked] = useState(false);
  return (
    <div
      onClick={() => setChecked(!checked)}
      className={`flex items-center gap-3 p-3 rounded-xl hover:bg-[#FFF8F0] transition-all cursor-pointer ${checked ? 'opacity-50' : ''}`}
    >
      <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${checked ? 'bg-[#48BB78] border-[#48BB78]' : 'border-[#FFDDB3]'}`}>
        {checked && (
          <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" className="check-anim"/>
          </svg>
        )}
      </div>
      <span className={`text-[#B35C00] font-medium ${checked ? 'line-through' : ''}`}>{amount} {unit}</span>
      <span className={`text-[#4D2800] ${checked ? 'line-through' : ''}`}>{item}</span>
    </div>
  );
}
