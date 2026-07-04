"use client";
import React, { useState, useRef, useEffect } from 'react';
import { recipes, allIngredients, type Recipe } from '@/data/recipes';
import { useAppContext } from '@/context/AppContext';
import AIAssistantWidget from '@/components/AIAssistantWidget';
import WeeklyPlanner from '@/components/WeeklyPlanner';

const cookAlongLanguages = [
  { name: 'English', code: 'en-US', label: 'English (US)' },
  { name: 'Hindi', code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { name: 'Telugu', code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { name: 'Tamil', code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { name: 'Malayalam', code: 'ml-IN', label: 'മലയാളം (Malayalam)' },
  { name: 'Kannada', code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
  { name: 'Bengali', code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { name: 'Marathi', code: 'mr-IN', label: 'मराठी (Marathi)' },
];

export default function Page() {
  const { favorites, toggleFavorite, shoppingList, addIngredientsToShop, clearShoppingList, toggleShopItem, removeShopItem, showToast, customRecipes, addCustomRecipe } = useAppContext();

  // Recipe section state
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [showFavOnly, setShowFavOnly] = useState(false);

  // Pantry state
  const [selectedIngredients, setSelectedIngredients] = useState<Set<string>>(new Set());
  const [matchingRecipes, setMatchingRecipes] = useState<Recipe[]>([]);
  const [showMatching, setShowMatching] = useState(false);
  const [customIngredients, setCustomIngredients] = useState<string[]>([]);
  const [newIngredientInput, setNewIngredientInput] = useState("");
  const [aiRecipeLoading, setAiRecipeLoading] = useState(false);
  const [aiRecipeResult, setAiRecipeResult] = useState<any | null>(null);
  const [isAiRecipeModalOpen, setIsAiRecipeModalOpen] = useState(false);
  const [aiServings, setAiServings] = useState(4);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTotal, setTimerTotal] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [customMin, setCustomMin] = useState(0);
  const [customSec, setCustomSec] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Modal state
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [stepMode, setStepMode] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [servings, setServings] = useState(0);
  const [showShopModal, setShowShopModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // YouTube language modal
  const [showYouTubeModal, setShowYouTubeModal] = useState(false);
  const [youtubeRecipe, setYoutubeRecipe] = useState<Recipe | null>(null);

  // Cook Along language states
  const [showCookAlongLangModal, setShowCookAlongLangModal] = useState(false);
  const [translationLoading, setTranslationLoading] = useState(false);
  const [translatedSteps, setTranslatedSteps] = useState<string[]>([]);
  const [cookAlongLang, setCookAlongLang] = useState('English');

  // Cook Along Voice Assistant states
  const [isListening, setIsListening] = useState(false);
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiVoiceResponse, setAiVoiceResponse] = useState("");

  // Step Timer States
  const [activeStepTimer, setActiveStepTimer] = useState<number | null>(null);
  const [stepTimerSecondsLeft, setStepTimerSecondsLeft] = useState(0);
  const [stepTimerRunning, setStepTimerRunning] = useState(false);
  const stepTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Combine static and custom recipes
  const allAvailableRecipes = [...recipes, ...customRecipes];

  // Filtered recipes
  const filteredRecipes = allAvailableRecipes.filter((r: any) => {
    const matchCat = category === 'all'
      || r.category === category
      || (category === 'south-indian' && r.region && r.region.toLowerCase().includes('south'));
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.ingredients.some((i: any) => i.item.toLowerCase().includes(search.toLowerCase()));
    const matchFav = !showFavOnly || favorites.includes(r.id);
    return matchCat && matchSearch && matchFav;
  });

  // Timer alarms
  const playAlarmSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const playBeep = (time: number, duration: number, frequency: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(frequency, time);
        
        gain.gain.setValueAtTime(0.35, time);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(time);
        osc.stop(time + duration);
      };

      const now = audioCtx.currentTime;
      // Electronic double beep sequence
      playBeep(now, 0.15, 880);
      playBeep(now + 0.2, 0.15, 880);
      
      playBeep(now + 0.5, 0.15, 880);
      playBeep(now + 0.7, 0.15, 880);
      
      playBeep(now + 1.0, 0.15, 880);
      playBeep(now + 1.2, 0.15, 880);
    } catch (e) {
      console.error("Audio Context error", e);
    }
  };

  const speakVoiceAlarm = (totalSeconds: number) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      
      let timeString = "";
      if (minutes > 0 && seconds > 0) {
        timeString = `${minutes} minute${minutes > 1 ? 's' : ''} and ${seconds} second${seconds > 1 ? 's' : ''}`;
      } else if (minutes > 0) {
        timeString = `${minutes} minute${minutes > 1 ? 's' : ''}`;
      } else {
        timeString = `${seconds} second${seconds > 1 ? 's' : ''}`;
      }
      
      const text = `Time is up, dear! Your ${timeString} cooking timer is over. Please check on your delicious food now!`;
      const utterance = new SpeechSynthesisUtterance(text);
      
      const voices = window.speechSynthesis.getVoices();
      const bestVoice = voices.find(v => v.lang.startsWith('en') && 
        (v.name.toLowerCase().includes('female') || 
         v.name.toLowerCase().includes('warm') || 
         v.name.toLowerCase().includes('natural') || 
         v.name.toLowerCase().includes('google') || 
         v.name.toLowerCase().includes('microsoft zira') ||
         v.name.toLowerCase().includes('samantha')));
         
      if (bestVoice) {
        utterance.voice = bestVoice;
      }
      
      utterance.pitch = 1.05;
      utterance.rate = 0.95;
      
      window.speechSynthesis.speak(utterance);
    }
  };

  // Cook Along Voice synthesis helpers
  const speakStepWithNativeTTS = (text: string, langName: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    
    // Clean text by stripping out any special emojis/symbols/hashtags for cleaner speech
    const cleanText = text.replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, "").trim();
    if (!cleanText) return;

    const langConfig = cookAlongLanguages.find(l => l.name === langName) || { code: 'en-US' };
    const voices = window.speechSynthesis.getVoices();
    
    // 1. Try to find a premium/natural female voice for the target language
    let matchedVoice = voices.find(v => {
      const vLang = v.lang.toLowerCase().replace('_', '-');
      const targetLang = langConfig.code.toLowerCase();
      const isLangMatch = vLang.includes(targetLang) || vLang.startsWith(targetLang.split('-')[0]);
      return isLangMatch && (
        v.name.toLowerCase().includes('female') || 
        v.name.toLowerCase().includes('shruti') || 
        v.name.toLowerCase().includes('kalpana') || 
        v.name.toLowerCase().includes('online') ||
        v.name.toLowerCase().includes('natural') ||
        v.name.toLowerCase().includes('zira') ||
        v.name.toLowerCase().includes('samantha')
      );
    });

    // 2. If no female/online voice, try to find any matching voice for the target language
    if (!matchedVoice) {
      matchedVoice = voices.find(v => {
        const vLang = v.lang.toLowerCase().replace('_', '-');
        const targetLang = langConfig.code.toLowerCase();
        return vLang.includes(targetLang) || vLang.startsWith(targetLang.split('-')[0]);
      });
    }

    let textToSpeak = cleanText;
    let targetLangCode = langConfig.code;

    // 3. Fallback: If no voice exists for the target language (e.g. Telugu is missing on user's system),
    // fall back to reading the original English step using a high-quality female English voice!
    if (!matchedVoice && langName !== 'English') {
      console.warn(`No voice engine found for ${langName} (${langConfig.code}). Falling back to English voice.`);
      matchedVoice = voices.find(v => 
        v.lang.toLowerCase().startsWith('en') && (
          v.name.toLowerCase().includes('female') || 
          v.name.toLowerCase().includes('zira') || 
          v.name.toLowerCase().includes('samantha') || 
          v.name.toLowerCase().includes('online') ||
          v.name.toLowerCase().includes('natural')
        )
      );
      if (!matchedVoice) {
        matchedVoice = voices.find(v => v.lang.toLowerCase().startsWith('en'));
      }
      
      // Load original English instruction step
      if (selectedRecipe && selectedRecipe.steps[currentStep]) {
        textToSpeak = selectedRecipe.steps[currentStep].replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, "").trim();
      }
      targetLangCode = 'en-US';
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang = targetLangCode;
    
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    
    utterance.rate = 0.85; // Slightly slower for clear step instructions
    utterance.pitch = 1.05; // Slightly higher pitch for warm motherly voice
    utterance.volume = 1.0;
    
    window.speechSynthesis.speak(utterance);
  };

  const speakStepWithCloudTTS = (text: string, langName: string) => {
    if (typeof window === 'undefined') return false;
    
    if ((window as any).currentCookAlongAudio) {
      try {
        (window as any).currentCookAlongAudio.pause();
      } catch (err) {
        console.error("Error pausing cloud audio:", err);
      }
    }

    // Clean text by stripping out any special emojis/symbols/hashtags for cleaner speech
    const cleanText = text.replace(/[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD00-\uDFFF]/g, "").trim();
    if (!cleanText) return false;

    const langConfig = cookAlongLanguages.find(l => l.name === langName) || { code: 'en-US' };
    const shortLang = langConfig.code.split('-')[0]; // e.g. 'te' from 'te-IN'
    const truncatedText = cleanText.substring(0, 200);

    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${shortLang}&client=tw-ob&q=${encodeURIComponent(truncatedText)}`;
    
    try {
      const audio = new Audio(url);
      (window as any).currentCookAlongAudio = audio;
      audio.play().catch(err => {
        console.warn("Cloud TTS autoplay failed or blocked, falling back to native TTS.", err);
        speakStepWithNativeTTS(text, langName);
      });
      return true;
    } catch (e) {
      console.error("Cloud TTS initialization failed, falling back to native TTS.", e);
      return false;
    }
  };

  const speakStepWithVoice = (text: string, langName: string) => {
    // Stop any ongoing native TTS
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    // Stop any ongoing cloud TTS
    if ((window as any).currentCookAlongAudio) {
      try {
        (window as any).currentCookAlongAudio.pause();
      } catch (err) {}
    }

    // Use cloud TTS (which is highly responsive, natural, and requires no local OS voice installation)
    // for all regional languages, or fall back to native synthesis if needed.
    const success = speakStepWithCloudTTS(text, langName);
    if (!success) {
      speakStepWithNativeTTS(text, langName);
    }
  };

  // Pre-load voices for browser synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const handleVoicesChanged = () => {
        window.speechSynthesis.getVoices();
      };
      window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
      window.speechSynthesis.getVoices();
      return () => {
        window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
      };
    }
  }, []);

  // Automatic Cook Along Voice Synthesis Trigger
  useEffect(() => {
    if (stepMode && selectedRecipe) {
      const textToSpeak = cookAlongLang !== 'English' && translatedSteps[currentStep]
        ? translatedSteps[currentStep]
        : selectedRecipe.steps[currentStep];
      
      speakStepWithVoice(textToSpeak, cookAlongLang);
    }
    return () => {
      if (typeof window !== 'undefined') {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        if ((window as any).currentCookAlongAudio) {
          try {
            (window as any).currentCookAlongAudio.pause();
          } catch (err) {}
        }
      }
    };
  }, [stepMode, currentStep, cookAlongLang, translatedSteps, selectedRecipe]);

  // Timer Effect
  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      timerRef.current = setTimeout(() => setTimerSeconds(s => s - 1), 1000);
    } else if (timerSeconds === 0 && timerRunning) {
      setTimerRunning(false);
      showToast('⏰ Timer finished!', 'success');
      playAlarmSound();
      speakVoiceAlarm(timerTotal);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [timerRunning, timerSeconds, timerTotal]);

  // Step duration extractor
  const getStepTimerMinutes = (stepText: string) => {
    if (!stepText) return null;
    const match = stepText.match(/(\d+)\s*(?:minute|min|minutes|mins)/i);
    return match ? parseInt(match[1]) : null;
  };

  // Step Countdown Timer Effect
  useEffect(() => {
    if (stepTimerRunning && stepTimerSecondsLeft > 0) {
      stepTimerRef.current = setTimeout(() => setStepTimerSecondsLeft(s => s - 1), 1000);
    } else if (stepTimerSecondsLeft === 0 && stepTimerRunning) {
      setStepTimerRunning(false);
      showToast('⏰ Step timer finished!', 'success');
      playAlarmSound();
      
      const timeStr = activeStepTimer ? `${activeStepTimer} minute${activeStepTimer > 1 ? 's' : ''}` : '';
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const text = `Step timer is complete, dear! Your ${timeStr} timer has ended. Please proceed to the next step.`;
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
      }
    }
    return () => { if (stepTimerRef.current) clearTimeout(stepTimerRef.current); };
  }, [stepTimerRunning, stepTimerSecondsLeft, activeStepTimer]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const timerProgress = timerTotal > 0 ? (timerSeconds / timerTotal) : 0;
  const circumference = 659.73;
  const strokeDashoffset = circumference * (1 - timerProgress);

  const setTimerPreset = (minutes: number) => {
    const secs = minutes * 60;
    setTimerSeconds(secs);
    setTimerTotal(secs);
    setTimerRunning(false);
  };

  const startTimer = () => {
    const secs = customMin * 60 + customSec;
    if (timerSeconds === 0 && secs > 0) {
      setTimerSeconds(secs);
      setTimerTotal(secs);
    }
    if (timerSeconds > 0) setTimerRunning(true);
  };

  const resetTimer = () => {
    setTimerRunning(false);
    setTimerSeconds(0);
    setTimerTotal(0);
  };

  // Pantry
  const toggleIngredient = (ing: string) => {
    const updated = new Set(selectedIngredients);
    if (updated.has(ing)) updated.delete(ing); else updated.add(ing);
    setSelectedIngredients(updated);
  };

  const selectCommon = () => {
    const common = ['Onion', 'Tomato', 'Garlic', 'Ginger', 'Oil', 'Salt', 'Eggs', 'Potatoes'];
    setSelectedIngredients(new Set(common));
  };

  const findMatchingRecipes = () => {
    if (selectedIngredients.size === 0) { showToast('Select some ingredients first!', 'error'); return; }
    const matched = recipes.filter(r =>
      r.ingredients.every(ing =>
        [...selectedIngredients].some(s => ing.item.toLowerCase().includes(s.toLowerCase()))
      )
    );
    setMatchingRecipes(matched);
    setShowMatching(true);
  };

  const addCustomIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newIngredientInput.trim();
    if (!val) return;
    
    const lowerVal = val.toLowerCase();
    const existsDefault = allIngredients.some(i => i.toLowerCase() === lowerVal);
    const existsCustom = customIngredients.some(i => i.toLowerCase() === lowerVal);
    
    if (existsDefault || existsCustom) {
      showToast(`"${val}" is already in the list!`, 'info');
      return;
    }
    
    const updatedCustom = [...customIngredients, val];
    setCustomIngredients(updatedCustom);
    
    const updatedSelected = new Set(selectedIngredients);
    updatedSelected.add(val);
    setSelectedIngredients(updatedSelected);
    
    setNewIngredientInput("");
    showToast(`Added "${val}" to your kitchen!`, 'success');
  };

  const removeCustomIngredient = (ing: string) => {
    const updatedCustom = customIngredients.filter(i => i !== ing);
    setCustomIngredients(updatedCustom);
    
    const updatedSelected = new Set(selectedIngredients);
    updatedSelected.delete(ing);
    setSelectedIngredients(updatedSelected);
  };

  const generateAIRecipe = async () => {
    if (selectedIngredients.size === 0) {
      showToast("Select some ingredients first!", "error");
      return;
    }
    
    setAiRecipeLoading(true);
    setAiRecipeResult(null);
    setIsAiRecipeModalOpen(true);
    
    const ingredientsList = Array.from(selectedIngredients).join(", ");
    
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Create a delicious, authentic Indian recipe that prominently uses these ingredients: ${ingredientsList}.

You MUST return the recipe in valid JSON format ONLY. Do not include any conversational text before or after the JSON. Do not wrap the JSON in markdown code blocks like \`\`\`json. Just return a single clean JSON string.

JSON Structure:
{
  "name": "Traditional Indian dish name (e.g. Aloo Masala)",
  "category": "lunch | dinner | breakfast | dessert | snack",
  "emoji": "🍛",
  "time": "e.g. 25 min",
  "servings": 4,
  "difficulty": "Easy | Medium | Hard",
  "color": "from-warm-400 to-warm-600",
  "description": "Short appetizing summary of this custom recipe.",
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
        setAiRecipeResult(parsed);
        setAiServings(parsed.servings || 4);
      } else {
        throw new Error("Failed to generate recipe");
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to generate AI recipe. Please try again.", "error");
      setIsAiRecipeModalOpen(false);
    } finally {
      setAiRecipeLoading(false);
    }
  };

  const [recipeCreatingLoading, setRecipeCreatingLoading] = useState(false);

  const handleCreateRecipeWithAI = async (recipeName: string) => {
    setRecipeCreatingLoading(true);
    showToast(`🤖 AI Chef is crafting "${recipeName}" recipe...`, "info");
    
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `Create an authentic, delicious Indian recipe details for this dish: "${recipeName}".

You MUST return the recipe in valid JSON format ONLY. Do not include any conversational text before or after the JSON. Do not wrap the JSON in markdown code blocks like \`\`\`json. Just return a single clean JSON string.

JSON Structure:
{
  "name": "${recipeName}",
  "category": "lunch | dinner | breakfast | dessert | snack",
  "emoji": "🍲",
  "time": "e.g. 35 min",
  "servings": 4,
  "difficulty": "Easy | Medium | Hard",
  "color": "from-orange-400 to-red-500",
  "description": "Appetizing description of this recipe.",
  "ingredients": [
    { "item": "ingredient name", "amount": "amount (number or fraction)", "unit": "unit (e.g. cup, tsp, pieces, g)" }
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
        
        // Assign a unique sequential ID starting above 1000
        const newRecipe = {
          ...parsed,
          id: Date.now(),
          region: parsed.region || "AI Crafted",
          youtubeSearch: parsed.youtubeSearch || parsed.name
        };
        
        addCustomRecipe(newRecipe);
        setSearch(""); // Reset search query so the new recipe is displayed immediately!
      } else {
        throw new Error("Invalid AI response");
      }
    } catch (error) {
      console.error("Error creating AI recipe:", error);
      showToast("Failed to create recipe. Please try again.", "error");
    } finally {
      setRecipeCreatingLoading(false);
    }
  };

  const openRecipe = (r: Recipe) => {
    setSelectedRecipe(r);
    setServings(r.servings);
    setStepMode(false);
    setCurrentStep(0);
  };

  const handleCookAlongLanguageSelect = async (lang: { name: string; code: string; label: string }) => {
    setShowCookAlongLangModal(false);
    
    if (!selectedRecipe) return;

    if (lang.name === 'English') {
      setCookAlongLang('English');
      setTranslatedSteps([]);
      setStepMode(true);
      setCurrentStep(0);
      return;
    }

    setTranslationLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "user",
              content: `You are a culinary translator. Translate these exact cooking steps for "${selectedRecipe.name}" into ${lang.name}. Make sure they are clear, natural-sounding, and easy to read. Keep each step corresponding to the original line index.

Original steps:
${selectedRecipe.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

You MUST return the translated steps ONLY as a valid JSON array of strings, matching the original count of steps exactly:
[
  "Step 1 translated to ${lang.name}",
  "Step 2 translated to ${lang.name}"
]
Do NOT return any conversational text, notes, or markdown. Only return the raw JSON array string.`
            }
          ]
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      const data = await response.json();
      if (data.choices && data.choices.length > 0) {
        let rawText = data.choices[0].message.content;
        if (rawText.includes("```")) {
          rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
        }
        const parsed = JSON.parse(rawText);
        if (Array.isArray(parsed)) {
          setTranslatedSteps(parsed);
          setCookAlongLang(lang.name);
          setStepMode(true);
          setCurrentStep(0);
        } else {
          throw new Error("Parsed content is not an array");
        }
      } else {
        throw new Error("Empty choices in response");
      }
    } catch (error) {
      console.error("Translation error:", error);
      showToast("Could not load translation. Falling back to English.", "info");
      setCookAlongLang('English');
      setTranslatedSteps([]);
      setStepMode(true);
      setCurrentStep(0);
    } finally {
      setTranslationLoading(false);
    }
  };

  const startVoiceRecognition = () => {
    if (typeof window === 'undefined') return;
    
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showToast("Voice recognition is not supported in this browser. Please use Chrome, Edge, or Safari.", "error");
      return;
    }

    // Stop any ongoing native/cloud TTS
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if ((window as any).currentCookAlongAudio) {
      try {
        (window as any).currentCookAlongAudio.pause();
      } catch (err) {}
    }

    const recognition = new SpeechRecognition();
    const activeLang = cookAlongLanguages.find(l => l.name === cookAlongLang) || { code: 'en-US' };
    recognition.lang = activeLang.code;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);
    setAiQuestion("");
    setAiVoiceResponse("Listening... Ask me a question!");

    recognition.onstart = () => {
      console.log("Speech recognition active");
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error:", event);
      setIsListening(false);
      setAiVoiceResponse("Sorry, dear. I couldn't hear that. Tap the mic to try again!");
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = async (event: any) => {
      const transcript = event.results[0][0].transcript.trim();
      setAiQuestion(transcript);

      const textToLower = transcript.toLowerCase();
      const isNextCommand = 
        textToLower.includes("next") || 
        textToLower.includes("తరువాత") || 
        textToLower.includes("తరువాతి") || 
        textToLower.includes("आगे") || 
        textToLower.includes("अगला");
        
      const isBackCommand = 
        textToLower.includes("back") || 
        textToLower.includes("previous") || 
        textToLower.includes("వెనుక") || 
        textToLower.includes("पीछे") || 
        textToLower.includes("पिछला");

      const isRepeatCommand = 
        textToLower.includes("repeat") || 
        textToLower.includes("మళ్ళీ") || 
        textToLower.includes("మళ్లీ") || 
        textToLower.includes("फिर से") || 
        textToLower.includes("दोहराओ");

      if (isNextCommand) {
        if (selectedRecipe && currentStep < selectedRecipe.steps.length - 1) {
          const reply = cookAlongLang === 'Telugu' ? "తరువాతి స్టెప్ కి వెళ్తున్నాను." : cookAlongLang === 'Hindi' ? "अगले चरण पर जा रहे हैं।" : "Going to the next step, dear.";
          setAiVoiceResponse(reply);
          speakStepWithVoice(reply, cookAlongLang);
          setTimeout(() => {
            setCurrentStep(s => s + 1);
            setAiQuestion("");
            setAiVoiceResponse("");
            // Clear step timer on transition
            setStepTimerRunning(false);
            setStepTimerSecondsLeft(0);
            setActiveStepTimer(null);
          }, 1800);
        } else {
          const reply = cookAlongLang === 'Telugu' ? "ఇది చివరి స్టెప్, ప్రియమైన." : cookAlongLang === 'Hindi' ? "आप पहले से ही आखिरी चरण पर हैं।" : "You are already on the last step, dear.";
          setAiVoiceResponse(reply);
          speakStepWithVoice(reply, cookAlongLang);
        }
        return;
      }

      if (isBackCommand) {
        if (currentStep > 0) {
          const reply = cookAlongLang === 'Telugu' ? "వెనుకటి స్టెప్ కి వెళ్తున్నాను." : cookAlongLang === 'Hindi' ? "पिछले चरण पर जा रहे हैं।" : "Going back to the previous step.";
          setAiVoiceResponse(reply);
          speakStepWithVoice(reply, cookAlongLang);
          setTimeout(() => {
            setCurrentStep(s => s - 1);
            setAiQuestion("");
            setAiVoiceResponse("");
            // Clear step timer on transition
            setStepTimerRunning(false);
            setStepTimerSecondsLeft(0);
            setActiveStepTimer(null);
          }, 1800);
        } else {
          const reply = cookAlongLang === 'Telugu' ? "ఇది మొదటి స్టెప్, ప్రియమైన." : cookAlongLang === 'Hindi' ? "आप पहले से ही पहले चरण पर हैं।" : "You are already on the first step, dear.";
          setAiVoiceResponse(reply);
          speakStepWithVoice(reply, cookAlongLang);
        }
        return;
      }

      if (isRepeatCommand) {
        const reply = cookAlongLang === 'Telugu' ? "మరోసారి చదువుతున్నాను." : cookAlongLang === 'Hindi' ? "दोहरा रही हूँ।" : "Sure! Repeating the instructions.";
        setAiVoiceResponse(reply);
        speakStepWithVoice(reply, cookAlongLang);
        setTimeout(() => {
          if (selectedRecipe) {
            const textToSpeak = cookAlongLang !== 'English' && translatedSteps[currentStep]
              ? translatedSteps[currentStep]
              : selectedRecipe.steps[currentStep];
            speakStepWithVoice(textToSpeak, cookAlongLang);
          }
          setAiQuestion("");
          setAiVoiceResponse("");
        }, 1800);
        return;
      }

      setAiVoiceResponse("Mom is thinking...");

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              {
                role: "system",
                content: `You are Mom, a warm, loving, expert Indian mother cooking alongside the user. 
                The user is currently cooking "${selectedRecipe?.name}" and is on Step ${currentStep + 1}: "${selectedRecipe?.steps[currentStep]}".
                Provide a very concise, warm, and highly practical answer to their question. Keep it under 2 sentences since it will be spoken out loud.`
              },
              {
                role: "user",
                content: `Question: ${transcript}`
              }
            ]
          })
        });

        if (!response.ok) throw new Error("AI response failed");

        const data = await response.json();
        if (data.choices && data.choices.length > 0) {
          let answer = data.choices[0].message.content.trim();

          // Optional translation if they are cooking in a regional language
          if (cookAlongLang !== 'English') {
            setAiVoiceResponse("Translating answer...");
            const transResponse = await fetch("/api/chat", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                messages: [
                  {
                    role: "user",
                    content: `Translate this exact cooking tip into ${cookAlongLang} while maintaining a warm motherly tone.
                    
                    Tip:
                    "${answer}"
                    
                    You MUST return the translated tip ONLY. Do not write any markdown code or introductory/conversational wrapper.`
                  }
                ]
              })
            });
            if (transResponse.ok) {
              const transData = await transResponse.json();
              if (transData.choices && transData.choices.length > 0) {
                answer = transData.choices[0].message.content.trim();
              }
            }
          }

          setAiVoiceResponse(answer);
          
          // Speak it aloud!
          speakStepWithVoice(answer, cookAlongLang);
        } else {
          throw new Error("No chat choices");
        }
      } catch (err) {
        console.error("AI Assistant Voice query error:", err);
        setAiVoiceResponse("I had a little trouble thinking of the answer, dear. Tap the mic to try again!");
      }
    };

    recognition.start();
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  const recipeCount = recipes.length;

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#FFFDF7]/80 backdrop-blur-xl border-b border-[#FFDDB3]/50 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#FFA64D] to-[#E53E3E] flex items-center justify-center shadow-lg shadow-[#FFC580]/30">
                <i className="fas fa-utensils text-white text-sm sm:text-base"></i>
              </div>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-[#4D2800] leading-tight">Mom's Kitchen</h1>
                <p className="text-[10px] sm:text-xs text-[#FF8C1A] font-medium tracking-wider uppercase">Cooked with Love</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-1">
              <button onClick={() => scrollToSection('recipes')} className="px-4 py-2 rounded-xl text-sm font-medium text-[#804200] hover:bg-[#FFEFD6] transition-all">Recipes</button>
              <button onClick={() => scrollToSection('pantry')} className="px-4 py-2 rounded-xl text-sm font-medium text-[#804200] hover:bg-[#FFEFD6] transition-all">What's in My Kitchen</button>
              <button onClick={() => scrollToSection('timer')} className="px-4 py-2 rounded-xl text-sm font-medium text-[#804200] hover:bg-[#FFEFD6] transition-all">Timer</button>
              <button onClick={() => scrollToSection('weekly-plan')} className="px-4 py-2 rounded-xl text-sm font-medium text-[#804200] hover:bg-[#FFEFD6] transition-all flex items-center gap-1.5">
                <i className="fas fa-calendar-week text-[#FFA64D] text-xs"></i>Weekly Plan
              </button>
              <button onClick={() => scrollToSection('tips')} className="px-4 py-2 rounded-xl text-sm font-medium text-[#804200] hover:bg-[#FFEFD6] transition-all">Tips</button>
              <button onClick={() => setShowShopModal(true)} className="ml-3 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white text-sm font-semibold shadow-lg shadow-[#FFC580]/30 hover:shadow-[#FFA64D]/50 hover:scale-105 transition-all flex items-center gap-2">
                <i className="fas fa-shopping-basket text-xs"></i>
                <span>Shopping List</span>
                {shoppingList.length > 0 && (
                  <span className="w-5 h-5 rounded-full bg-[#E53E3E] text-white text-[10px] font-bold flex items-center justify-center">{shoppingList.length}</span>
                )}
              </button>
            </div>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden w-10 h-10 rounded-xl bg-[#FFEFD6] flex items-center justify-center">
              <i className={`fas ${mobileMenuOpen ? 'fa-times' : 'fa-bars'} text-[#804200]`}></i>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div className={`mobile-menu fixed inset-0 z-[60] bg-[#FFFDF7] md:hidden ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="flex items-center justify-between p-4 border-b border-[#FFDDB3]">
          <h2 className="font-display text-xl font-bold text-[#4D2800]">Menu</h2>
          <button onClick={() => setMobileMenuOpen(false)} className="w-10 h-10 rounded-xl bg-[#FFEFD6] flex items-center justify-center">
            <i className="fas fa-times text-[#804200]"></i>
          </button>
        </div>
        <div className="p-6 flex flex-col gap-2">
          {[['book-open', 'recipes', 'Recipes'], ['search', 'pantry', "What's in My Kitchen"], ['clock', 'timer', 'Timer'], ['calendar-week', 'weekly-plan', 'Weekly Meal Plan'], ['lightbulb', 'tips', 'Tips']].map(([icon, id, label]) => (
            <button key={id} onClick={() => scrollToSection(id)} className="w-full text-left px-5 py-4 rounded-2xl text-[#4D2800] font-medium hover:bg-[#FFEFD6] transition-all flex items-center gap-3">
              <i className={`fas fa-${icon} text-[#FFA64D] w-6`}></i> {label}
            </button>
          ))}
          <button onClick={() => { setShowShopModal(true); setMobileMenuOpen(false); }} className="w-full text-left px-5 py-4 rounded-2xl text-[#4D2800] font-medium hover:bg-[#FFEFD6] transition-all flex items-center gap-3">
            <i className="fas fa-shopping-basket text-[#FFA64D] w-6"></i> Shopping List
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <section className="hero-bg noise-overlay pt-28 sm:pt-36 pb-20 sm:pb-32 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFDDB3]/60 text-[#B35C00] text-sm font-medium mb-6 animate-fadeInUp">
                <i className="fas fa-heart text-[#FC8181] text-xs"></i>
                <span>Homemade recipes, just like mom makes</span>
              </div>
              <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-[#4D2800] leading-[1.1] mb-6 animate-fadeInUp stagger-1">
                Cook with
                <span className="relative inline-block">
                  <span className="relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-[#FF8C1A] to-[#E53E3E]"> Confidence</span>
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none"><path d="M2 8C40 2 80 2 100 6C120 10 160 4 198 8" stroke="#FF8C1A" strokeWidth="3" strokeLinecap="round" opacity="0.4"/></svg>
                </span>
                <br />& Love
              </h2>
              <p className="text-[#B35C00] text-lg sm:text-xl max-w-xl mx-auto lg:mx-0 mb-8 animate-fadeInUp stagger-2 leading-relaxed">
                Your personal recipe book with step-by-step instructions, smart ingredient matching, built-in timer, and shopping list — all in one place.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start animate-fadeInUp stagger-3">
                <button onClick={() => scrollToSection('recipes')} className="px-8 py-4 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold text-lg shadow-xl shadow-[#FFA64D]/30 hover:shadow-[#FF8C1A]/50 hover:scale-105 transition-all flex items-center justify-center gap-3">
                  <i className="fas fa-fire-burner"></i>
                  Start Cooking
                </button>
                <button onClick={() => scrollToSection('pantry')} className="px-8 py-4 rounded-2xl bg-white/80 backdrop-blur text-[#804200] font-semibold text-lg border-2 border-[#FFDDB3] hover:border-[#FFA64D] hover:scale-105 transition-all flex items-center justify-center gap-3">
                  <i className="fas fa-magnifying-glass text-[#FFA64D]"></i>
                  What Can I Make?
                </button>
              </div>
              <div className="flex items-center gap-8 mt-10 justify-center lg:justify-start animate-fadeInUp stagger-4">
                <div className="text-center"><p className="font-display text-2xl sm:text-3xl font-bold text-[#804200]">{recipeCount}</p><p className="text-xs text-[#FF8C1A] font-medium">Recipes</p></div>
                <div className="w-px h-10 bg-[#FFDDB3]"></div>
                <div className="text-center"><p className="font-display text-2xl sm:text-3xl font-bold text-[#804200]">5</p><p className="text-xs text-[#FF8C1A] font-medium">Categories</p></div>
                <div className="w-px h-10 bg-[#FFDDB3]"></div>
                <div className="text-center"><p className="font-display text-2xl sm:text-3xl font-bold text-[#804200]"><i className="fas fa-infinity text-[#FF8C1A]"></i></p><p className="text-xs text-[#FF8C1A] font-medium">Love</p></div>
              </div>
            </div>
            <div className="relative flex justify-center animate-fadeInUp stagger-3">
              <div className="relative">
                <div className="absolute -top-6 -left-6 w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FC8181] to-[#F56565] flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: '0s' }}>
                  <span className="text-3xl">🍅</span>
                </div>
                <div className="absolute -top-4 -right-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#68D391] to-[#48BB78] flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: '0.5s' }}>
                  <span className="text-2xl">🌿</span>
                </div>
                <div className="absolute -bottom-4 -left-8 w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFC580] to-[#FFA64D] flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: '1s' }}>
                  <span className="text-2xl">🧄</span>
                </div>
                <div className="absolute -bottom-6 -right-6 w-16 h-16 rounded-2xl bg-gradient-to-br from-yellow-300 to-yellow-400 flex items-center justify-center animate-float shadow-lg" style={{ animationDelay: '1.5s' }}>
                  <span className="text-3xl">🌶️</span>
                </div>
                <div className="w-72 h-72 sm:w-80 sm:h-80 rounded-[3rem] bg-gradient-to-br from-[#FFDDB3] via-[#FFEFD6] to-[#FFF9E8] shadow-2xl shadow-[#FFC580]/30 flex items-center justify-center relative overflow-hidden border-4 border-white/50">
                  <div className="text-center">
                    <div className="relative inline-block">
                      <span className="text-8xl">🍳</span>
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex gap-1">
                        <div className="w-1.5 h-8 bg-[#FFC580]/60 rounded-full steam-line"></div>
                        <div className="w-1.5 h-10 bg-[#FFC580]/40 rounded-full steam-line"></div>
                        <div className="w-1.5 h-7 bg-[#FFC580]/50 rounded-full steam-line"></div>
                      </div>
                    </div>
                    <p className="font-display text-xl font-bold text-[#804200] mt-4">Ready to Cook?</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recipes Section */}
      <section id="recipes" className="py-20 sm:py-28 bg-[#FFF8F0] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#FFEFD6] text-[#E67500] text-sm font-semibold mb-4">RECIPE COLLECTION</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4D2800] mb-4">Explore Delicious Recipes</h2>
            <p className="text-[#B35C00] text-lg max-w-2xl mx-auto">Each recipe comes with detailed ingredients, step-by-step instructions, and handy features to make cooking a breeze.</p>
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <i className="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-[#FFA64D]"></i>
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search recipes by name or ingredient..."
                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-white border-2 border-[#FFDDB3] focus:border-[#FFA64D] focus:ring-4 focus:ring-[#FFEFD6] outline-none text-[#4D2800] placeholder-[#FFA64D] transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFavOnly(!showFavOnly)}
                className={`px-5 py-3.5 rounded-2xl border-2 transition-all flex items-center gap-2 font-medium ${showFavOnly ? 'border-[#E53E3E] bg-[#FFF5F5] text-[#E53E3E]' : 'bg-white border-[#FFDDB3] hover:border-[#E53E3E] text-[#B35C00] hover:text-[#E53E3E]'}`}
              >
                <i className={`${showFavOnly ? 'fas' : 'far'} fa-heart`}></i>
                <span className="hidden sm:inline">Favorites</span>
              </button>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap gap-2 mb-10">
            {[
              { id: 'all', label: 'All', icon: 'grip-vertical' },
              { id: 'breakfast', label: 'Breakfast', icon: 'sun' },
              { id: 'lunch', label: 'Lunch', icon: 'bowl-food' },
              { id: 'dinner', label: 'Dinner', icon: 'plate-wheat' },
              { id: 'snack', label: 'Snacks', icon: 'cookie-bite' },
              { id: 'dessert', label: 'Desserts', icon: 'ice-cream' },
              { id: 'south-indian', label: 'South Indian 🌴', icon: 'pepper-hot' },
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategory(cat.id)}
                className={`cat-pill px-5 py-2.5 rounded-xl border-2 text-sm font-semibold ${category === cat.id ? 'active border-transparent text-white' : 'border-[#FFDDB3] text-[#804200]'}`}
              >
                <span><i className={`fas fa-${cat.icon} mr-1.5 text-xs`}></i>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Recipe Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredRecipes.map((r, i) => (
              <div
                key={r.id}
                className="recipe-card bg-white rounded-2xl overflow-hidden border border-[#FFEFD6] shadow-sm animate-fadeInUp cursor-pointer group"
                style={{ animationDelay: `${i * 0.08}s` }}
                onClick={() => openRecipe(r)}
              >
                <div className={`h-48 bg-gradient-to-br ${r.color} relative overflow-hidden flex items-center justify-center`}>
                  <span className="text-7xl recipe-img group-hover:scale-110 transition-transform duration-300">{r.emoji}</span>
                  <button
                    onClick={e => { e.stopPropagation(); toggleFavorite(r.id); }}
                    className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all shadow-sm"
                  >
                    <i className={`${favorites.includes(r.id) ? 'fas' : 'far'} fa-heart ${favorites.includes(r.id) ? 'text-[#E53E3E]' : 'text-[#FFA64D]'}`}></i>
                  </button>
                  <div className="absolute bottom-3 left-3 flex gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur text-xs font-semibold text-[#804200]"><i className="far fa-clock mr-1"></i>{r.time}</span>
                    <span className="px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur text-xs font-semibold text-[#804200]"><i className="fas fa-users mr-1 text-[10px]"></i>{r.servings}</span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-display text-lg font-bold text-[#4D2800] leading-tight">{r.name}</h3>
                    <span className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${(r as any).difficulty === 'Easy' ? 'bg-[#C6F6D5] text-[#276749]' : (r as any).difficulty === 'Medium' ? 'bg-[#FFEFD6] text-[#B35C00]' : 'bg-[#FED7D7] text-[#9B2C2C]'}`}>{(r as any).difficulty}</span>
                  </div>
                  <p className="text-[#B35C00] text-sm leading-relaxed line-clamp-2">{r.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[#FFA64D] text-xs font-medium">
                    <span className="px-2 py-1 rounded-md bg-[#FFF8F0] capitalize"><i className="fas fa-tag mr-1"></i>{r.category}</span>
                    <span className="px-2 py-1 rounded-md bg-[#FFF8F0]">{r.ingredients.length} ingredients</span>
                    {(r as any).region && (
                      <span className="px-2 py-1 rounded-md bg-[#EDF2FF] text-[#4C51BF] text-[10px]"><i className="fas fa-map-pin mr-1"></i>{(r as any).region}</span>
                    )}
                  </div>
                </div>
                {/* YouTube Watch Button — always visible at bottom of card */}
                <button
                  onClick={e => { e.stopPropagation(); setYoutubeRecipe(r as any); setShowYouTubeModal(true); }}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-all group-hover:bg-red-700"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                  Watch Recipe on YouTube
                  <i className="fas fa-language text-white/80 text-xs"></i>
                </button>
              </div>
            ))}
          </div>
          {filteredRecipes.length === 0 && (
            <div className="text-center py-16 bg-white/40 backdrop-blur rounded-3xl border border-[#FFEFD6] p-8 max-w-xl mx-auto shadow-sm animate-fadeIn">
              <span className="text-6xl mb-4 block">🔍</span>
              <h3 className="font-display text-2xl font-bold text-[#804200] mb-2">No recipes found</h3>
              <p className="text-[#B35C00] mb-6">Try a different search or category.</p>
              
              {search.trim() && (
                <div className="border-t border-[#FFDDB3] pt-6">
                  <p className="text-sm font-semibold text-[#804200] mb-4">
                    ✨ Want to add "{search}" to your kitchen?
                  </p>
                  <p className="text-xs text-[#B35C00]/80 mb-6 leading-relaxed">
                    Mom's AI Chef can custom create an authentic recipe for "{search}" right now, and automatically save it in your personal recipe book!
                  </p>
                  <button
                    onClick={() => handleCreateRecipeWithAI(search)}
                    className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-bold text-sm shadow-md shadow-[#FFA64D]/25 hover:shadow-[#FF8C1A]/40 hover:scale-105 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
                  >
                    <i className="fas fa-wand-magic-sparkles"></i>
                    Ask AI to Create "{search}"
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* What's in My Kitchen */}
      <section id="pantry" className="py-20 sm:py-28 bg-gradient-to-b from-[#FFF8F0] to-[#FFEFD6] relative noise-overlay">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#C6F6D5] text-[#276749] text-sm font-semibold mb-4">SMART MATCHING</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4D2800] mb-4">What's in My Kitchen?</h2>
            <p className="text-[#B35C00] text-lg max-w-2xl mx-auto">Select the ingredients you have on hand, and we'll tell you what you can cook right now!</p>
          </div>
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-3xl shadow-xl shadow-[#FFDDB3]/30 border border-[#FFEFD6] p-6 sm:p-8 mb-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-basket-shopping text-[#FFA64D]"></i> Select Your Ingredients</h3>
                <div className="flex gap-2">
                  <button onClick={selectCommon} className="px-3 py-1.5 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-xs font-semibold hover:bg-[#FFDDB3] transition-all">Common Items</button>
                  <button onClick={() => { setSelectedIngredients(new Set()); setCustomIngredients([]); }} className="px-3 py-1.5 rounded-lg bg-[#FFF5F5] text-[#E53E3E] text-xs font-semibold hover:bg-[#FED7D7] transition-all">Clear All</button>
                </div>
              </div>

              {/* Add Custom Ingredient Form */}
              <form onSubmit={addCustomIngredient} className="flex gap-2 mb-6 max-w-md">
                <input
                  type="text"
                  value={newIngredientInput}
                  onChange={(e) => setNewIngredientInput(e.target.value)}
                  placeholder="Can't find an ingredient? Type it here..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#FFDDB3] focus:border-[#FFA64D] focus:ring-1 focus:ring-[#FFA64D] outline-none text-sm text-[#4D2800] bg-[#FFF8F0]/30 placeholder-[#FFA64D]/60"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white text-sm font-semibold shadow-md shadow-[#FFA64D]/25 hover:shadow-[#FF8C1A]/40 transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <i className="fas fa-plus text-xs"></i> Add
                </button>
              </form>

              <div className="flex flex-wrap gap-2 mb-8">
                {allIngredients.map(ing => (
                  <button
                    key={ing}
                    onClick={() => toggleIngredient(ing)}
                    className={`ingredient-tag px-3 py-1.5 rounded-lg border text-sm transition-all cursor-pointer ${selectedIngredients.has(ing) ? 'selected border-transparent' : 'border-[#FFDDB3] text-[#804200] hover:border-[#FFA64D]'}`}
                  >
                    {ing}
                  </button>
                ))}
                {customIngredients.map(ing => (
                  <div
                    key={ing}
                    className={`ingredient-tag px-3 py-1.5 rounded-lg border text-sm transition-all flex items-center gap-2 ${selectedIngredients.has(ing) ? 'selected border-transparent text-white' : 'border-[#FFA64D] text-[#FFA64D] bg-[#FFF8F0]'}`}
                  >
                    <button onClick={() => toggleIngredient(ing)} className="cursor-pointer font-medium">
                      {ing}
                    </button>
                    <button onClick={() => removeCustomIngredient(ing)} className="hover:text-red-500 transition-colors cursor-pointer ml-1">
                      <i className="fas fa-times text-xs"></i>
                    </button>
                  </div>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="grid sm:grid-cols-2 gap-4">
                <button onClick={findMatchingRecipes} className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#48BB78] to-[#38A169] text-white font-semibold text-base sm:text-lg shadow-lg shadow-[#68D391]/30 hover:shadow-[#48BB78]/50 hover:scale-[1.02] transition-all flex items-center justify-center gap-3 cursor-pointer">
                  <i className="fas fa-magnifying-glass"></i>
                  Find Matching Recipes
                </button>
                <button onClick={generateAIRecipe} className="w-full py-4 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold text-base sm:text-lg shadow-lg shadow-[#FFA64D]/30 hover:shadow-[#FF8C1A]/50 hover:scale-[1.02] transition-all flex items-center justify-center gap-3 cursor-pointer">
                  <i className="fas fa-wand-magic-sparkles"></i>
                  Ask AI for Custom Recipe
                </button>
              </div>
            </div>
            {showMatching && (
              <div>
                <h3 className="font-display text-2xl font-bold text-[#4D2800] mb-6 flex items-center gap-2">
                  <i className="fas fa-check-circle text-[#48BB78]"></i>
                  {matchingRecipes.length > 0 ? 'You can make these recipes!' : 'No exact matches — try selecting more ingredients'}
                </h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  {matchingRecipes.map(r => (
                    <div key={r.id} onClick={() => openRecipe(r)} className="recipe-card bg-white rounded-2xl p-4 border border-[#FFEFD6] shadow-sm flex items-center gap-4 cursor-pointer">
                      <span className="text-4xl">{r.emoji}</span>
                      <div>
                        <h4 className="font-display font-bold text-[#4D2800]">{r.name}</h4>
                        <p className="text-[#B35C00] text-sm">{r.time} • {r.difficulty}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Timer Section */}
      <section id="timer" className="py-20 sm:py-28 bg-[#4D2800] relative overflow-hidden noise-overlay">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 rounded-full bg-[#FF8C1A] blur-[100px]"></div>
          <div className="absolute bottom-20 right-20 w-80 h-80 rounded-full bg-[#E53E3E] blur-[120px]"></div>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#804200] text-[#FFC580] text-sm font-semibold mb-4">COOKING TIMER</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4">Set Your Timer</h2>
            <p className="text-[#FFA64D] text-lg">Never overcook again! Quick presets or set your own time.</p>
          </div>
          <div className="bg-[#804200]/50 backdrop-blur-xl rounded-3xl border border-[#B35C00]/50 p-8 sm:p-12">
            {/* Preset Buttons */}
            <div className="flex flex-wrap justify-center gap-3 mb-10">
              {[1, 3, 5, 10, 15, 20, 30, 45, 60].map(min => (
                <button key={min} onClick={() => setTimerPreset(min)} className="px-5 py-2.5 rounded-xl bg-[#B35C00]/50 text-[#FFDDB3] font-medium hover:bg-[#B35C00]/80 transition-all border border-[#B35C00]/30">
                  {min < 60 ? `${min} min` : '1 hour'}
                </button>
              ))}
            </div>
            {/* Timer Display */}
            <div className="flex justify-center mb-10">
              <div className="relative">
                <svg width="240" height="240" viewBox="0 0 240 240" className="transform -rotate-90">
                  <circle cx="120" cy="120" r="105" fill="none" stroke="#3D2500" strokeWidth="8"/>
                  <circle cx="120" cy="120" r="105" fill="none" stroke="url(#timerGrad)" strokeWidth="8" strokeLinecap="round" strokeDasharray="659.73" strokeDashoffset={strokeDashoffset} className="timer-ring"/>
                  <defs>
                    <linearGradient id="timerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FFA64D"/>
                      <stop offset="100%" stopColor="#E53E3E"/>
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="font-display text-5xl sm:text-6xl font-bold text-white tracking-tight">{formatTime(timerSeconds)}</div>
                  <div className="text-[#FFA64D] text-sm font-medium mt-1">{timerRunning ? 'Cooking...' : timerSeconds > 0 ? 'Paused' : 'Set a time to start'}</div>
                </div>
              </div>
            </div>
            {/* Custom Input & Controls */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
              <div className="flex items-center gap-2 bg-[#B35C00]/50 rounded-xl px-4 py-3 border border-[#B35C00]/30">
                <input type="number" min="0" max="180" value={customMin} onChange={e => setCustomMin(parseInt(e.target.value) || 0)} className="w-16 bg-transparent text-white text-center text-xl font-bold outline-none" placeholder="min"/>
                <span className="text-[#FFA64D] font-medium">min</span>
                <span className="text-[#B35C00]">:</span>
                <input type="number" min="0" max="59" value={customSec} onChange={e => setCustomSec(parseInt(e.target.value) || 0)} className="w-16 bg-transparent text-white text-center text-xl font-bold outline-none" placeholder="sec"/>
                <span className="text-[#FFA64D] font-medium">sec</span>
              </div>
            </div>
            <div className="flex justify-center gap-4">
              {!timerRunning ? (
                <button onClick={startTimer} className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg shadow-[#FF8C1A]/30 hover:scale-105 transition-all flex items-center gap-2">
                  <i className="fas fa-play text-sm"></i> Start
                </button>
              ) : (
                <button onClick={() => setTimerRunning(false)} className="px-8 py-3.5 rounded-2xl bg-[#B35C00] text-white font-semibold hover:scale-105 transition-all flex items-center gap-2">
                  <i className="fas fa-pause text-sm"></i> Pause
                </button>
              )}
              <button onClick={resetTimer} className="px-8 py-3.5 rounded-2xl bg-[#B35C00]/50 text-[#FFC580] font-semibold border border-[#B35C00]/30 hover:scale-105 transition-all flex items-center gap-2">
                <i className="fas fa-rotate-right text-sm"></i> Reset
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Weekly Meal Planner Section ─── */}
      <section id="weekly-plan" className="py-20 sm:py-28 relative overflow-hidden">
        {/* Beautiful background */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1a0a00] via-[#2d1200] to-[#4D2800]"></div>
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23FF8C1A\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }}></div>
        {/* Floating orbs */}
        <div className="absolute top-20 left-10 w-64 h-64 rounded-full bg-[#FFA64D]/10 blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-48 h-48 rounded-full bg-[#E53E3E]/10 blur-3xl"></div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#FFA64D]/20 text-[#FFC580] text-sm font-semibold mb-4 border border-[#FFA64D]/30">
              <i className="fas fa-robot mr-2"></i>AI-POWERED
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-white mb-4">
              Weekly Meal Planner
            </h2>
            <p className="text-[#FFC580] text-lg max-w-2xl mx-auto">
              Answer a few questions about your diet and preferences. Our AI creates a complete 7-day plan — veg or non-veg — saved to your account.
            </p>
          </div>

          {/* Planner Card */}
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl shadow-black/30 overflow-hidden">
            <div className="bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] px-6 py-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                <i className="fas fa-calendar-week text-white text-sm"></i>
              </div>
              <div>
                <h3 className="text-white font-bold">Your Personal Meal Plan</h3>
                <p className="text-white/70 text-xs">Personalized • Firebase Saved • Veg & Non-Veg</p>
              </div>
              <div className="ml-auto flex gap-2">
                <div className="w-3 h-3 rounded-full bg-white/40"></div>
                <div className="w-3 h-3 rounded-full bg-white/40"></div>
                <div className="w-3 h-3 rounded-full bg-white/40"></div>
              </div>
            </div>
            <div className="p-6 sm:p-10">
              <WeeklyPlanner />
            </div>
          </div>
        </div>
      </section>

      {/* Tips Section */}
      <section id="tips" className="py-20 sm:py-28 bg-[#FFF8F0] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-block px-4 py-1.5 rounded-full bg-[#FED7D7] text-[#C53030] text-sm font-semibold mb-4">HANDY TIPS</span>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#4D2800] mb-4">Kitchen Wisdom</h2>
            <p className="text-[#B35C00] text-lg max-w-2xl mx-auto">Little tips and tricks that make a big difference in your cooking.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { bg: 'bg-[#FFEFD6]', emoji: '🧂', title: 'Salt Timing Matters', text: 'Add salt at different stages — a little at the beginning for flavor, adjust at the end. This creates depth instead of just saltiness.' },
              { bg: 'bg-[#C6F6D5]', emoji: '🫒', title: 'Hot Pan, Cold Oil', text: 'Heat the pan first, then add oil. This prevents sticking and gives a better sear. The oil should shimmer, not smoke.' },
              { bg: 'bg-[#FED7D7]', emoji: '🍖', title: 'Rest Your Meat', text: 'Let cooked meat rest for 5-10 minutes before cutting. This redistributes juices and keeps it incredibly tender.' },
              { bg: 'bg-yellow-100', emoji: '🧅', title: "Don't Crowd the Pan", text: 'Overcrowding lowers the temperature and steams food instead of searing it. Cook in batches for that perfect golden crust.' },
              { bg: 'bg-blue-100', emoji: '🍝', title: 'Save Pasta Water', text: 'That starchy pasta water is liquid gold! Add a splash to your sauce to help it cling to the pasta beautifully.' },
              { bg: 'bg-purple-100', emoji: '✨', title: 'Toast Your Spices', text: 'Dry-toast whole spices in a hot pan for 30-60 seconds before using. This awakens their essential oils and deepens flavor enormously.' },
            ].map(tip => (
              <div key={tip.title} className="bg-white rounded-2xl p-6 border border-[#FFEFD6] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all">
                <div className={`w-12 h-12 rounded-xl ${tip.bg} flex items-center justify-center mb-4`}><span className="text-2xl">{tip.emoji}</span></div>
                <h3 className="font-display text-lg font-bold text-[#4D2800] mb-2">{tip.title}</h3>
                <p className="text-[#B35C00] text-sm leading-relaxed">{tip.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#4D2800] text-[#FFC580] py-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFA64D] to-[#E53E3E] flex items-center justify-center">
              <i className="fas fa-utensils text-white text-sm"></i>
            </div>
            <span className="font-display text-xl font-bold text-white">Mom's Kitchen</span>
          </div>
          <p className="text-[#FF8C1A] text-sm mb-6">Made with <i className="fas fa-heart text-[#FC8181] text-xs"></i> for the best cook in the world</p>
          <div className="flex justify-center gap-4 mb-6">
            <button onClick={() => window.print()} className="w-10 h-10 rounded-xl bg-[#804200] flex items-center justify-center hover:bg-[#B35C00] transition-all" title="Print Recipes"><i className="fas fa-print text-[#FFA64D]"></i></button>
            <button onClick={() => { const data = JSON.stringify(recipes, null, 2); const b = new Blob([data], {type: 'application/json'}); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'moms-kitchen-recipes.json'; a.click(); }} className="w-10 h-10 rounded-xl bg-[#804200] flex items-center justify-center hover:bg-[#B35C00] transition-all" title="Export Data"><i className="fas fa-download text-[#FFA64D]"></i></button>
            <button onClick={() => { if(confirm('Clear all saved data?')){ localStorage.clear(); window.location.reload(); } }} className="w-10 h-10 rounded-xl bg-[#804200] flex items-center justify-center hover:bg-[#9B2C2C] transition-all" title="Reset All Data"><i className="fas fa-trash text-[#FFA64D]"></i></button>
          </div>
          <p className="text-[#B35C00] text-xs">All recipes stored locally on your device. No data is sent anywhere.</p>
        </div>
      </footer>

      {/* Recipe Detail Modal */}
      {selectedRecipe && !stepMode && (
        <div className="fixed inset-0 z-[80] flex">
          <div className="modal-overlay absolute inset-0" onClick={() => setSelectedRecipe(null)}></div>
          <div className="absolute inset-2 sm:inset-4 md:inset-8 lg:inset-y-8 lg:inset-x-[10%] xl:inset-x-[15%] bg-[#FFF8F0] rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-scaleIn">
            <div className="overflow-y-auto flex-1">
              {/* Hero */}
              <div className={`relative h-56 sm:h-64 bg-gradient-to-br ${selectedRecipe.color} flex items-center justify-center`}>
                <span className="text-8xl sm:text-9xl">{selectedRecipe.emoji}</span>
                <button onClick={() => setSelectedRecipe(null)} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all">
                  <i className="fas fa-times text-[#804200]"></i>
                </button>
                <button onClick={() => toggleFavorite(selectedRecipe.id)} className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur flex items-center justify-center hover:scale-110 transition-all">
                  <i className={`${favorites.includes(selectedRecipe.id) ? 'fas' : 'far'} fa-heart ${favorites.includes(selectedRecipe.id) ? 'text-[#E53E3E]' : 'text-[#FFA64D]'}`}></i>
                </button>
              </div>
              <div className="p-6 sm:p-8 max-w-3xl mx-auto">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="far fa-clock mr-1"></i>{selectedRecipe.time}</span>
                  <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="fas fa-users mr-1 text-xs"></i>{servings} servings</span>
                  <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${selectedRecipe.difficulty === 'Easy' ? 'bg-[#C6F6D5] text-[#276749]' : selectedRecipe.difficulty === 'Medium' ? 'bg-[#FFEFD6] text-[#B35C00]' : 'bg-[#FED7D7] text-[#9B2C2C]'}`}>{selectedRecipe.difficulty}</span>
                  <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold capitalize">{selectedRecipe.category}</span>
                  {(selectedRecipe as any).region && (
                    <span className="px-3 py-1 rounded-lg bg-[#EDF2FF] text-[#4C51BF] text-sm font-semibold">
                      <i className="fas fa-map-pin mr-1"></i>{(selectedRecipe as any).region}
                    </span>
                  )}
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#4D2800] mb-3">{selectedRecipe.name}</h2>
                <p className="text-[#B35C00] text-lg mb-8 leading-relaxed">{selectedRecipe.description}</p>

                {/* Serving Adjuster */}
                <div className="bg-[#FFF8F0] rounded-2xl p-5 mb-8 border border-[#FFEFD6]">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-semibold text-[#4D2800] flex items-center gap-2"><i className="fas fa-scale-balanced text-[#FFA64D]"></i> Adjust Servings</label>
                    <span className="font-display text-2xl font-bold text-[#E67500]">{servings}</span>
                  </div>
                  <input type="range" min="1" max="20" value={servings} onChange={e => setServings(parseInt(e.target.value))} className="w-full"/>
                  <div className="flex justify-between text-xs text-[#FFA64D] mt-1"><span>1</span><span>20</span></div>
                </div>

                {/* Ingredients */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-carrot text-[#FFA64D]"></i> Ingredients</h3>
                    <button onClick={() => addIngredientsToShop(selectedRecipe)} className="px-4 py-2 rounded-xl bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold hover:bg-[#FFDDB3] transition-all flex items-center gap-2">
                      <i className="fas fa-cart-plus text-xs"></i> Add to Shopping List
                    </button>
                  </div>
                  <div className="space-y-2">
                    {selectedRecipe.ingredients.map((ing, idx) => {
                      const ratio = servings / selectedRecipe.servings;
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
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-list-ol text-[#FFA64D]"></i> Instructions</h3>
                    <button onClick={() => setShowCookAlongLangModal(true)} className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white text-sm font-semibold shadow-lg shadow-[#FFC580]/30 hover:scale-105 transition-all flex items-center gap-2">
                      <i className="fas fa-shoe-prints text-xs"></i> Step-by-Step Mode
                    </button>
                  </div>
                  <div className="space-y-4">
                    {selectedRecipe.steps.map((step, idx) => (
                      <div key={idx} className="flex gap-4 p-4 rounded-xl bg-white border border-[#FFEFD6] hover:shadow-sm transition-all">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] text-white flex items-center justify-center shrink-0 text-sm font-bold">{idx + 1}</div>
                        <p className="text-[#804200] leading-relaxed pt-1">{step}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3 pt-4 border-t border-[#FFEFD6]">
                  <button onClick={() => setShowCookAlongLangModal(true)} className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg shadow-[#FFC580]/30 hover:scale-105 transition-all flex items-center gap-2">
                    <i className="fas fa-play text-xs"></i> Cook Along
                  </button>
                  <button onClick={() => { setTimerPreset(parseInt(selectedRecipe.time)); setSelectedRecipe(null); scrollToSection('timer'); }} className="px-6 py-3 rounded-2xl bg-white border-2 border-[#FFDDB3] text-[#804200] font-semibold hover:border-[#FFA64D] hover:scale-105 transition-all flex items-center gap-2">
                    <i className="far fa-clock text-[#FFA64D]"></i> Set Timer
                  </button>
                  <button onClick={() => addIngredientsToShop(selectedRecipe)} className="px-6 py-3 rounded-2xl bg-white border-2 border-[#FFDDB3] text-[#804200] font-semibold hover:border-[#FFA64D] hover:scale-105 transition-all flex items-center gap-2">
                    <i className="fas fa-shopping-basket text-[#FFA64D]"></i> Add to Shopping
                  </button>
                  {(selectedRecipe as any).youtubeSearch && (
                    <button 
                      onClick={() => { setYoutubeRecipe(selectedRecipe as any); setShowYouTubeModal(true); }}
                      className="px-6 py-3 rounded-2xl bg-red-600 text-white font-semibold hover:bg-red-700 hover:scale-105 transition-all flex items-center gap-2 shadow-md"
                    >
                      <i className="fab fa-youtube"></i> Watch Recipe
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step-by-Step Mode */}
      {selectedRecipe && stepMode && (
        <div className="fixed inset-0 z-[90] bg-gradient-to-br from-[#1A0C00] via-[#3D1E00] to-[#140800] overflow-y-auto no-print">
          {/* Dynamic glowing background orbs */}
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-[#FFA64D]/10 blur-[100px] pointer-events-none"></div>
          <div className="absolute bottom-10 right-10 w-80 h-80 rounded-full bg-[#E53E3E]/5 blur-[100px] pointer-events-none"></div>

          <div className="min-h-screen flex flex-col justify-between p-4 sm:p-8 relative z-10">
            {/* Header: Progress Bar */}
            <div className="max-w-6xl w-full mx-auto mb-6 sm:mb-8 text-left">
              <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2">
                <span className="text-[#FFA64D] flex items-center gap-1.5 font-bold uppercase tracking-wider">
                  <i className="fas fa-kitchen-set animate-pulse"></i> Cooking: {selectedRecipe.name}
                </span>
                <span className="text-[#FFC580] opacity-90 font-mono">
                  Step {currentStep + 1} of {selectedRecipe.steps.length} ({Math.round(((currentStep + 1)/selectedRecipe.steps.length)*100)}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#804200]/30 rounded-full overflow-hidden shadow-inner border border-[#FFA64D]/15">
                <div 
                  className="h-full bg-gradient-to-r from-[#FFA64D] via-[#FF8C1A] to-[#E53E3E] shadow-[0_0_15px_rgba(255,140,26,0.6)] transition-all duration-500 rounded-full" 
                  style={{ width: `${((currentStep + 1)/selectedRecipe.steps.length)*100}%` }}
                ></div>
              </div>
            </div>

            {/* Main responsive column grid */}
            <div className="max-w-6xl w-full mx-auto flex-1 grid lg:grid-cols-12 gap-6 sm:gap-8 items-start mb-8 w-full">
              
              {/* Left Column: Active Step Card (takes 7 cols on desktop) */}
              <div className="lg:col-span-7 flex flex-col gap-6 h-full text-left">
                
                {/* Overhauled frosted glass step card */}
                <div className="backdrop-blur-2xl bg-white/[0.04] border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[360px]">
                  
                  {/* Card Header Flex Bar */}
                  <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-full bg-[#FFA64D]/10 text-[#FFA64D] text-xs font-bold border border-[#FFA64D]/20 flex items-center gap-1.5">
                        <i className="fas fa-list-ol text-[10px]"></i> Step {currentStep + 1} of {selectedRecipe.steps.length}
                      </span>
                      <span className="px-3 py-1.5 rounded-full bg-[#804200]/30 text-[#FFEFD6] text-xs font-semibold border border-[#FFA64D]/10">
                        🌐 {cookAlongLang}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        const textToSpeak = cookAlongLang !== 'English' && translatedSteps[currentStep]
                          ? translatedSteps[currentStep]
                          : selectedRecipe.steps[currentStep];
                        speakStepWithVoice(textToSpeak, cookAlongLang);
                      }}
                      className="px-4 py-2 rounded-full bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white text-xs font-bold shadow-lg shadow-[#FF8C1A]/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <i className="fas fa-volume-up text-xs"></i> Read Step
                    </button>
                  </div>

                  {/* Step Step Circle indicator & Step instructions content */}
                  <div className="flex-1 flex flex-col gap-4 text-left">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] text-white flex items-center justify-center text-lg font-bold shadow-lg shadow-[#FF8C1A]/10">
                      {currentStep + 1}
                    </div>

                    <div className="space-y-4">
                      {cookAlongLang !== 'English' && translatedSteps[currentStep] ? (
                        <div className="space-y-3">
                          <p className="text-white text-lg sm:text-2xl font-bold leading-relaxed tracking-wide font-display">{translatedSteps[currentStep]}</p>
                          <p className="text-[#FFC580] text-sm sm:text-base italic leading-relaxed opacity-85 border-l-2 border-[#FFA64D]/30 pl-3">"{selectedRecipe.steps[currentStep]}"</p>
                        </div>
                      ) : (
                        <p className="text-white text-lg sm:text-2xl leading-relaxed tracking-wide font-display">{selectedRecipe.steps[currentStep]}</p>
                      )}
                    </div>
                  </div>

                  {/* Smart Step-Based Cooking Timer Button */}
                  {(() => {
                    const minutes = getStepTimerMinutes(selectedRecipe.steps[currentStep]);
                    if (minutes === null) return null;

                    const formatStepTime = (totalSecs: number) => {
                      const m = Math.floor(totalSecs / 60);
                      const s = totalSecs % 60;
                      return `${m}:${String(s).padStart(2, '0')}`;
                    };

                    return (
                      <div className="mt-6 pt-6 border-t border-white/5 flex items-center justify-between gap-4 flex-wrap">
                        <div className="text-left flex-1 min-w-[200px]">
                          <p className="text-xs text-[#FFC580] font-semibold flex items-center gap-1">
                            <i className="far fa-clock text-[#FFA64D]"></i> STEP DURATION DETECTED
                          </p>
                          <p className="text-xs sm:text-sm text-white font-bold opacity-90 mt-1">{minutes} Minute timer suggested for this step.</p>
                        </div>

                        {stepTimerRunning ? (
                          <div className="flex items-center gap-3 bg-[#E53E3E]/15 border border-[#E53E3E]/20 px-4 py-2 rounded-2xl animate-pulse">
                            <span className="font-mono text-white text-lg font-bold tracking-widest">{formatStepTime(stepTimerSecondsLeft)}</span>
                            <button
                              onClick={() => setStepTimerRunning(false)}
                              className="px-3 py-1 rounded-xl bg-[#E53E3E] text-white text-xs font-semibold hover:scale-105 active:scale-95 transition-all cursor-pointer"
                            >
                              Pause
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setActiveStepTimer(minutes);
                              setStepTimerSecondsLeft(minutes * 60);
                              setStepTimerRunning(true);
                            }}
                            className="px-4 py-2.5 rounded-2xl bg-[#E6FFFA]/10 border border-[#B2F5EA]/20 text-[#B2F5EA] text-xs sm:text-sm font-bold shadow-md hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer animate-pulse-glow"
                          >
                            <i className="fas fa-hourglass-start text-[#319795]"></i> Start {minutes}-Min Timer
                          </button>
                        )}
                      </div>
                    );
                  })()}

                </div>
              </div>

              {/* Right Column: AI Voice Assistant & Ingredients Checklist (takes 5 cols on desktop) */}
              <div className="lg:col-span-5 flex flex-col gap-6 w-full text-left">
                
                {/* Overhauled Voice AI Assistant Card */}
                <div className="backdrop-blur-2xl bg-white/[0.04] border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col text-left">
                  
                  <div className="flex items-center gap-4 mb-4">
                    {/* Glowing Mic button */}
                    <button
                      onClick={startVoiceRecognition}
                      className={`w-14 h-14 rounded-full flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                        isListening
                          ? 'bg-red-500 text-white animate-pulse shadow-[0_0_20px_rgba(239,68,68,0.7)]'
                          : 'bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white hover:scale-105 shadow-md shadow-[#FF8C1A]/20'
                      }`}
                    >
                      {isListening ? (
                        <i className="fas fa-microphone text-xl animate-bounce"></i>
                      ) : (
                        <i className="fas fa-microphone text-xl"></i>
                      )}
                    </button>
                    
                    <div className="flex-1">
                      <h4 className="font-display font-semibold text-[#FFEFD6] text-sm flex items-center gap-1.5">
                        <i className="fas fa-sparkles text-[#FFA64D] text-xs"></i> 
                        {isListening ? 'Listening, dear...' : "Hands-Free Voice AI"}
                      </h4>
                      <p className="text-xs text-[#FFA64D]/75 mt-0.5 leading-tight">
                        {isListening 
                          ? 'Say: "Next", "Back", "Repeat" or ask a question!' 
                          : "Tap mic to speak. Say 'Next' or 'Back' to navigate hands-free!"}
                      </p>
                    </div>
                  </div>

                  {/* Assistant Chat Bubbles */}
                  {(aiQuestion || aiVoiceResponse) && (
                    <div className="mt-2 pt-4 border-t border-white/5 space-y-3">
                      {aiQuestion && (
                        <div className="flex justify-end">
                          <div className="bg-[#FFA64D]/15 text-[#FFF8F0] px-4 py-2 rounded-2xl rounded-tr-none text-xs max-w-[85%] border border-[#FFA64D]/10 animate-fadeInUp">
                            <p className="font-semibold text-xs text-[#FFA64D]/80 mb-0.5">You said:</p>
                            <p className="text-sm font-medium">"{aiQuestion}"</p>
                          </div>
                        </div>
                      )}
                      
                      {aiVoiceResponse && (
                        <div className="flex justify-start">
                          <div className="bg-[#4D2800]/60 text-white px-4 py-3 rounded-2xl rounded-tl-none text-xs max-w-[85%] border border-[#FFA64D]/15 relative pr-10 animate-fadeInUp">
                            <p className="font-semibold text-xs text-[#FFA64D] mb-0.5 flex items-center gap-1">
                              <i className="fas fa-mortar-pestle text-[10px]"></i> Mom says:
                            </p>
                            <p className="text-sm leading-relaxed">{aiVoiceResponse}</p>
                            {aiVoiceResponse !== "Mom is thinking..." && aiVoiceResponse !== "Listening..." && aiVoiceResponse !== "Translating response..." && (
                              <button
                                onClick={() => speakStepWithVoice(aiVoiceResponse, cookAlongLang)}
                                className="absolute right-2 top-2 w-6 h-6 rounded-full bg-[#804200] text-[#FFEFD6] flex items-center justify-center hover:scale-110 active:scale-95 transition-all shadow-sm cursor-pointer"
                                title="Repeat speech"
                              >
                                <i className="fas fa-volume-up text-[10px]"></i>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Overhauled Recipe Ingredients Checklist */}
                <div className="backdrop-blur-2xl bg-white/[0.04] border border-white/10 rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col text-left">
                  <h4 className="font-display font-semibold text-[#FFEFD6] mb-3 text-sm flex items-center gap-1.5">
                    <i className="fas fa-basket-shopping text-[#FFA64D] text-xs"></i> Ingredients Checklist
                  </h4>
                  <p className="text-xs text-[#FFA64D]/70 mb-4 leading-tight">Double check your quantities and check items off as you go:</p>
                  
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {selectedRecipe.ingredients.map((ing, idx) => (
                      <IngredientRowCompact key={idx} amount={ing.amount} unit={ing.unit} item={ing.item} servingsRatio={servings/selectedRecipe.servings || 1} />
                    ))}
                  </div>
                </div>

              </div>

            </div>

            {/* Bottom Screen Navigation Controls */}
            <div className="max-w-6xl w-full mx-auto mt-auto pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <button 
                onClick={() => {
                  setStepMode(false);
                  setSelectedRecipe(null);
                  setTranslatedSteps([]);
                  setCookAlongLang('English');
                  setAiQuestion("");
                  setAiVoiceResponse("");
                  setIsListening(false);
                  setStepTimerRunning(false);
                  setStepTimerSecondsLeft(0);
                  setActiveStepTimer(null);
                  if ((window as any).currentCookAlongAudio) {
                    try { (window as any).currentCookAlongAudio.pause(); } catch(e){}
                  }
                }} 
                className="px-6 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-semibold hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer order-last sm:order-first"
              >
                <i className="fas fa-times"></i> Exit Cook Along
              </button>

              <div className="flex items-center gap-3">
                {currentStep > 0 && (
                  <button 
                    onClick={() => {
                      setCurrentStep(s => s - 1);
                      setAiQuestion("");
                      setAiVoiceResponse("");
                      // Clear step timer on navigation
                      setStepTimerRunning(false);
                      setStepTimerSecondsLeft(0);
                      setActiveStepTimer(null);
                    }} 
                    className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/10 text-white font-semibold transition-all flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <i className="fas fa-arrow-left"></i> Previous
                  </button>
                )}
                
                {currentStep < selectedRecipe.steps.length - 1 ? (
                  <button 
                    onClick={() => {
                      setCurrentStep(s => s + 1);
                      setAiQuestion("");
                      setAiVoiceResponse("");
                      // Clear step timer on navigation
                      setStepTimerRunning(false);
                      setStepTimerSecondsLeft(0);
                      setActiveStepTimer(null);
                    }} 
                    className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg shadow-[#FF8C1A]/20 hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    Next Step <i className="fas fa-arrow-right"></i>
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      setStepMode(false);
                      setSelectedRecipe(null);
                      setTranslatedSteps([]);
                      setCookAlongLang('English');
                      setAiQuestion("");
                      setAiVoiceResponse("");
                      setIsListening(false);
                      setStepTimerRunning(false);
                      setStepTimerSecondsLeft(0);
                      setActiveStepTimer(null);
                      if ((window as any).currentCookAlongAudio) {
                        try { (window as any).currentCookAlongAudio.pause(); } catch(e){}
                      }
                      showToast('Recipe complete! Enjoy your meal 🍽️', 'success');
                    }} 
                    className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#48BB78] to-[#38A169] text-white font-semibold shadow-lg shadow-[#48BB78]/20 hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <i className="fas fa-check"></i> Done! Enjoy!
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Shopping List Modal */}
      {showShopModal && (
        <div className="fixed inset-0 z-[80] flex">
          <div className="modal-overlay absolute inset-0" onClick={() => setShowShopModal(false)}></div>
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-[#FFF8F0] shadow-2xl flex flex-col animate-slideInRight">
            <div className="p-6 border-b border-[#FFDDB3] flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-shopping-basket text-[#FFA64D]"></i> Shopping List</h3>
              <button onClick={() => setShowShopModal(false)} className="w-10 h-10 rounded-xl bg-[#FFEFD6] flex items-center justify-center hover:bg-[#FFDDB3] transition-all"><i className="fas fa-times text-[#B35C00]"></i></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {shoppingList.length === 0 ? (
                <div className="text-center py-12">
                  <span className="text-5xl mb-4 block">🛒</span>
                  <p className="text-[#B35C00] font-medium">Your shopping list is empty</p>
                  <p className="text-[#FFA64D] text-sm mt-1">Open a recipe and add ingredients!</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {shoppingList.map((item, idx) => (
                    <div key={idx} className={`shop-item flex items-center gap-3 p-3 rounded-xl bg-white border border-[#FFEFD6] ${item.checked ? 'checked' : ''}`}>
                      <button onClick={() => toggleShopItem(idx)} className={`w-6 h-6 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${item.checked ? 'bg-[#48BB78] border-[#48BB78]' : 'border-[#FFDDB3]'}`}>
                        {item.checked && <i className="fas fa-check text-white text-xs"></i>}
                      </button>
                      <div className="flex-1">
                        <span className="text-[#804200] font-medium text-sm">{item.amount} {item.unit} </span>
                        <span className="text-[#4D2800] text-sm">{item.item}</span>
                        {item.recipe && <p className="text-[#FFA64D] text-xs">{item.recipe}</p>}
                      </div>
                      <button onClick={() => removeShopItem(idx)} className="w-7 h-7 rounded-lg flex items-center justify-center text-[#FFA64D] hover:bg-[#FED7D7] hover:text-[#E53E3E] transition-all">
                        <i className="fas fa-times text-xs"></i>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-6 border-t border-[#FFDDB3]">
              <div className="flex gap-3">
                <button onClick={() => { clearShoppingList(); }} className="flex-1 py-3 rounded-xl bg-[#FFF5F5] text-[#E53E3E] font-semibold hover:bg-[#FED7D7] transition-all">Clear All</button>
                <button onClick={() => { const text = shoppingList.map(i => `• ${i.amount} ${i.unit} ${i.item}`).join('\n'); navigator.clipboard.writeText(text); showToast('Copied to clipboard!', 'success'); }} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg shadow-[#FFC580]/30 hover:scale-105 transition-all flex items-center justify-center gap-2">
                  <i className="fas fa-copy text-xs"></i> Copy List
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Recipe Modal */}
      {isAiRecipeModalOpen && (
        <div className="fixed inset-0 z-[80] flex animate-fadeIn">
          <div className="modal-overlay absolute inset-0" onClick={() => setIsAiRecipeModalOpen(false)}></div>
          <div className="absolute inset-2 sm:inset-4 md:inset-8 lg:inset-y-8 lg:inset-x-[10%] xl:inset-x-[15%] bg-[#FFF8F0] rounded-3xl overflow-hidden shadow-2xl flex flex-col animate-scaleIn">
            <div className="overflow-y-auto flex-1 p-6 sm:p-8">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] flex items-center justify-center">
                    <i className="fas fa-wand-magic-sparkles text-white text-sm animate-pulse"></i>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#4D2800]">AI Custom Recipe</h2>
                </div>
                <button onClick={() => setIsAiRecipeModalOpen(false)} className="w-10 h-10 rounded-full bg-white border border-[#FFEFD6] shadow-sm flex items-center justify-center hover:scale-110 transition-all cursor-pointer">
                  <i className="fas fa-times text-[#804200]"></i>
                </button>
              </div>

              {aiRecipeLoading ? (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                  <div className="w-16 h-16 border-4 border-[#FFA64D]/30 border-t-[#FF8C1A] rounded-full animate-spin mb-4"></div>
                  <p className="text-[#804200] font-medium animate-pulse">Mom's Assistant is custom crafting your recipe...</p>
                  <p className="text-xs text-[#FFA64D] mt-2">Cooking up the perfect instructions with Abacus AI...</p>
                </div>
              ) : aiRecipeResult ? (
                <div className="max-w-3xl mx-auto">
                  <div className="relative h-48 sm:h-56 bg-gradient-to-br from-[#FFA64D] to-[#FF8C1A] rounded-3xl flex items-center justify-center shadow-md mb-8">
                    <span className="text-8xl">{aiRecipeResult.emoji || '🍛'}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mb-6">
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="far fa-clock mr-1"></i>{aiRecipeResult.time || '25 min'}</span>
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold"><i className="fas fa-users mr-1 text-xs"></i>{aiServings} servings</span>
                    <span className={`px-3 py-1 rounded-lg text-sm font-semibold ${aiRecipeResult.difficulty === 'Easy' ? 'bg-[#C6F6D5] text-[#276749]' : aiRecipeResult.difficulty === 'Hard' ? 'bg-[#FED7D7] text-[#9B2C2C]' : 'bg-[#FFEFD6] text-[#B35C00]'}`}>{aiRecipeResult.difficulty || 'Medium'}</span>
                    <span className="px-3 py-1 rounded-lg bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold capitalize">{aiRecipeResult.category || 'Lunch'}</span>
                  </div>

                  <h2 className="font-display text-3xl font-bold text-[#4D2800] mb-3">{aiRecipeResult.name}</h2>
                  <p className="text-[#B35C00] text-lg mb-8 leading-relaxed">{aiRecipeResult.description}</p>

                  {/* Servings Adjuster */}
                  <div className="bg-[#FFF8F0] rounded-2xl p-5 mb-8 border border-[#FFEFD6]">
                    <div className="flex items-center justify-between mb-3">
                      <label className="font-semibold text-[#4D2800] flex items-center gap-2"><i className="fas fa-scale-balanced text-[#FFA64D]"></i> Adjust Servings</label>
                      <span className="font-display text-2xl font-bold text-[#E67500]">{aiServings}</span>
                    </div>
                    <input type="range" min="1" max="20" value={aiServings} onChange={e => setAiServings(parseInt(e.target.value))} className="w-full cursor-pointer"/>
                    <div className="flex justify-between text-xs text-[#FFA64D] mt-1"><span>1</span><span>20</span></div>
                  </div>

                  {/* Ingredients */}
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-display text-xl font-bold text-[#4D2800] flex items-center gap-2"><i className="fas fa-carrot text-[#FFA64D]"></i> Ingredients</h3>
                      <button 
                        onClick={() => {
                          const customRecipeObj = {
                            name: aiRecipeResult.name,
                            ingredients: aiRecipeResult.ingredients
                          };
                          addIngredientsToShop(customRecipeObj as any);
                        }} 
                        className="px-4 py-2 rounded-xl bg-[#FFEFD6] text-[#B35C00] text-sm font-semibold hover:bg-[#FFDDB3] transition-all flex items-center gap-2 cursor-pointer"
                      >
                        <i className="fas fa-cart-plus text-xs"></i> Add to Shopping List
                      </button>
                    </div>
                    <div className="space-y-2">
                      {aiRecipeResult.ingredients?.map((ing: any, idx: number) => {
                        const ratio = aiServings / (aiRecipeResult.servings || 4);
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
                    <h3 className="font-display text-xl font-bold text-[#4D2800] mb-4 flex items-center gap-2"><i className="fas fa-list-ol text-[#FFA64D]"></i> Steps</h3>
                    <div className="space-y-4">
                      {aiRecipeResult.steps?.map((step: string, idx: number) => (
                        <div key={idx} className="flex gap-4">
                          <div className="w-8 h-8 rounded-full bg-[#FFEFD6] text-[#B35C00] font-bold flex items-center justify-center shrink-0">{idx + 1}</div>
                          <p className="text-[#4D2800] pt-1">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mom's Pro Tip */}
                  {aiRecipeResult.proTip && (
                    <div className="bg-[#E6FFFA] border border-[#B2F5EA] rounded-2xl p-6 mb-8 flex gap-4 items-start animate-fadeIn">
                      <span className="text-3xl">💡</span>
                      <div>
                        <h4 className="font-display font-bold text-[#234E52] mb-1">Mom's Pro-Tip</h4>
                        <p className="text-[#2C7A7B] text-sm leading-relaxed">{aiRecipeResult.proTip}</p>
                      </div>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-3 mt-8">
                    <button
                      onClick={() => { setYoutubeRecipe(aiRecipeResult as any); setShowYouTubeModal(true); }}
                      className="px-6 py-4 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg shadow-red-200/50 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <i className="fab fa-youtube text-lg"></i> Watch on YouTube
                    </button>
                    <button onClick={() => setIsAiRecipeModalOpen(false)} className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-[#FFA64D] to-[#FF8C1A] text-white font-semibold shadow-lg shadow-[#FFC580]/30 hover:scale-[1.02] transition-all flex items-center justify-center gap-2 cursor-pointer">
                      <i className="fas fa-check"></i> Done
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-[#B35C00]">
                  Failed to load generated recipe. Please try again.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* YouTube Language Modal */}
      {showYouTubeModal && youtubeRecipe && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowYouTubeModal(false)}></div>
          <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden w-full max-w-md animate-scaleIn">
            {/* Header */}
            <div className="bg-gradient-to-r from-red-600 to-red-800 p-6 text-white text-left">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-2xl">
                    {youtubeRecipe.emoji}
                  </div>
                  <div>
                    <p className="text-red-200 text-xs font-medium uppercase tracking-wider">Watch on YouTube</p>
                    <h3 className="font-bold text-lg leading-tight">{youtubeRecipe.name}</h3>
                  </div>
                </div>
                <button onClick={() => setShowYouTubeModal(false)} className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-all cursor-pointer">
                  <i className="fas fa-times text-sm"></i>
                </button>
              </div>
              <p className="text-red-200 text-sm">Choose your preferred language to find the best tutorial videos.</p>
            </div>

            {/* Language Options */}
            <div className="p-6 text-left">
              <p className="text-[#4D2800] font-semibold mb-4 text-sm">🌐 Select Language</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { lang: 'English',   flag: '🇬🇧', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} English recipe` },
                  { lang: 'Hindi',     flag: '🇮🇳', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Hindi recipe` },
                  { lang: 'Telugu',    flag: '🌺', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Telugu lo` },
                  { lang: 'Tamil',     flag: '🌸', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Tamil recipe` },
                  { lang: 'Malayalam', flag: '🌴', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Malayalam recipe` },
                  { lang: 'Kannada',   flag: '🌻', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Kannada recipe` },
                  { lang: 'Bengali',   flag: '🌷', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Bengali recipe` },
                  { lang: 'Marathi',   flag: '🌼', query: `${youtubeRecipe.youtubeSearch || youtubeRecipe.name} Marathi recipe` },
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
                    defaultValue={youtubeRecipe.youtubeSearch || youtubeRecipe.name}
                    id="yt-custom-search"
                    className="flex-1 px-3 py-2 rounded-xl border-2 border-[#FFDDB3] text-[#4D2800] text-sm focus:outline-none focus:border-red-400"
                  />
                  <button
                    onClick={() => {
                      const input = (document.getElementById('yt-custom-search') as HTMLInputElement)?.value;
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

      {/* AI Recipe Creation Loading Modal */}
      {recipeCreatingLoading && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>
          <div className="relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm text-center animate-scaleIn">
            <div className="w-16 h-16 border-4 border-[#FFA64D]/30 border-t-[#FF8C1A] rounded-full animate-spin mb-4 mx-auto"></div>
            <h3 className="font-display text-xl font-bold text-[#4D2800] mb-2">Creating Recipe</h3>
            <p className="text-sm text-[#B35C00]">Mom's AI Chef is custom crafting your authentic recipe for you...</p>
            <p className="text-xs text-[#FFA64D] mt-2 font-medium">Adding to your recipes list automatically...</p>
          </div>
        </div>
      )}

      {/* Cook Along Language Selection Modal */}
      {showCookAlongLangModal && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowCookAlongLangModal(false)}></div>
          <div className="relative bg-[#FFF8F0] w-full max-w-lg rounded-3xl p-6 sm:p-8 shadow-2xl border border-[#FFDDB3] animate-scaleIn">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display text-2xl font-bold text-[#4D2800] flex items-center gap-2">
                <i className="fas fa-language text-[#FFA64D]"></i> Cook Along Language
              </h3>
              <button onClick={() => setShowCookAlongLangModal(false)} className="w-10 h-10 rounded-xl bg-[#FFEFD6] flex items-center justify-center hover:bg-[#FFDDB3] transition-all text-[#B35C00] cursor-pointer">
                <i className="fas fa-times"></i>
              </button>
            </div>
            
            <p className="text-[#804200] mb-6 text-sm sm:text-base leading-relaxed">
              Select your preferred language. Mom will translate the steps and guide you step-by-step with an interactive voiceover!
            </p>
            
            <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-2">
              {cookAlongLanguages.map((lang) => (
                <button
                  key={lang.name}
                  onClick={() => handleCookAlongLanguageSelect(lang)}
                  className="p-4 rounded-2xl bg-white border border-[#FFDDB3] hover:border-[#FFA64D] hover:bg-[#FFEFD6]/40 text-left transition-all hover:scale-[1.02] flex flex-col gap-1 shadow-sm hover:shadow-md cursor-pointer"
                >
                  <span className="font-bold text-[#4D2800] text-sm sm:text-base">{lang.label}</span>
                  <span className="text-xs text-[#804200]/70 flex items-center gap-1">
                    <i className="fas fa-volume-up text-[10px]"></i> voiceover
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cook Along Translation Loader */}
      {translationLoading && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-[#4D2800]/85 backdrop-blur-md"></div>
          <div className="relative bg-white rounded-3xl shadow-2xl p-8 max-w-sm text-center animate-scaleIn border-2 border-[#FFDDB3]">
            <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-[#FFEFD6] animate-pulse"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-[#FFA64D] animate-spin"></div>
              <i className="fas fa-magic text-3xl text-[#FFA64D] animate-bounce"></i>
            </div>
            <h3 className="font-display text-xl font-bold text-[#4D2800] mb-2">Mom is Translating...</h3>
            <p className="text-sm text-[#B35C00] leading-relaxed">
              Preparing your custom recipe instructions and voiceover guide. Just a mother's warm moment...
            </p>
          </div>
        </div>
      )}

      <AIAssistantWidget />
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

// Compact ingredient checklist for step drawer
function IngredientRowCompact({ amount, unit, item, servingsRatio }: { amount: string; unit: string; item: string; servingsRatio: number }) {
  const [checked, setChecked] = useState(false);
  const amt = parseFloat(amount);
  const adjustedAmount = !isNaN(amt) ? (amt * servingsRatio).toFixed(amt * servingsRatio % 1 === 0 ? 0 : 1) : amount;
  
  return (
    <div
      onClick={() => setChecked(!checked)}
      className={`flex items-center gap-2 p-2 rounded-xl hover:bg-white/5 transition-all cursor-pointer ${checked ? 'opacity-40' : ''}`}
    >
      <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-all ${checked ? 'bg-[#48BB78] border-[#48BB78]' : 'border-[#FFDDB3]/40'}`}>
        {checked && (
          <svg className="w-3.5 h-3.5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
      </div>
      <span className={`text-xs text-[#FFC580] font-semibold ${checked ? 'line-through' : ''}`}>{adjustedAmount} {unit}</span>
      <span className={`text-xs text-white opacity-90 ${checked ? 'line-through' : ''}`}>{item}</span>
    </div>
  );
}
