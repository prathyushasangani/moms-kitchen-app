import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { preferences } = await req.json();

    const systemPrompt = `You are a professional Indian nutritionist and meal planner. 
Create a healthy, balanced 7-day meal plan (Monday to Sunday) with Breakfast, Lunch, Dinner, and one Snack per day.
You MUST respond with valid JSON only — no extra text, no markdown fences.`;

    const userPrompt = `Create a complete 7-day Indian meal plan based on these preferences:
- Diet: ${preferences.dietType} (${preferences.dietType === 'veg' ? 'strictly vegetarian, no meat/eggs/fish' : preferences.dietType === 'non-veg' ? 'includes chicken, fish, eggs, and vegetarian dishes' : 'mostly vegetarian with occasional chicken/eggs'})
- Allergies / Foods to avoid: ${preferences.allergies || 'None'}
- Number of people: ${preferences.people || 2}
- Cooking skill: ${preferences.skill || 'Intermediate'}
- Health goals: ${preferences.healthGoal || 'Balanced nutrition'}
- Extra preferences: ${preferences.extraPrefs || 'None'}

Return ONLY a JSON object in this exact structure:
{
  "weekPlan": {
    "Monday": {
      "breakfast": { "name": "...", "emoji": "...", "time": "...", "description": "..." },
      "lunch": { "name": "...", "emoji": "...", "time": "...", "description": "..." },
      "dinner": { "name": "...", "emoji": "...", "time": "...", "description": "..." },
      "snack": { "name": "...", "emoji": "...", "time": "...", "description": "..." }
    },
    "Tuesday": { ... },
    "Wednesday": { ... },
    "Thursday": { ... },
    "Friday": { ... },
    "Saturday": { ... },
    "Sunday": { ... }
  },
  "nutritionTips": ["tip1", "tip2", "tip3"],
  "shoppingHighlights": ["item1", "item2", "item3", "item4", "item5"]
}

Make sure:
- Breakfast items are quick (under 20 min) on weekdays, elaborate on weekends
- Include South Indian, North Indian, and regional variety
- Lunch and Dinner MUST always be rice-based dishes (e.g. Biryani, Pulao, Curd Rice, Jeera Rice with Dal, Steamed Rice with Sambar/Rasam/Curry, Lemon Rice, Coconut Rice, Fried Rice). DO NOT suggest rotis, chapatis, naans, parathas, or wraps for lunch and dinner. Rice is strictly mandatory for both lunch and dinner.
- ${preferences.dietType === 'non-veg' ? 'Add chicken curry, egg dishes, or fish on 3-4 days' : 'All meals must be vegetarian'}
- Avoid: ${preferences.allergies || 'nothing specific'}
- Keep descriptions short (1 sentence max)`;

    const response = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY || 's2_8d7fc7a1a90742538830faafc36ef0b8'}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    let rawText = data.choices[0].message.content;
    // Strip markdown fences if present
    rawText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(rawText);
    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Meal Plan API Error:', error);
    return NextResponse.json({ error: 'Failed to generate meal plan' }, { status: 500 });
  }
}
