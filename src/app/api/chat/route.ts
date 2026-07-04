import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const response = await fetch('https://routellm.abacus.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ABACUSAI_API_KEY || 's2_8d7fc7a1a90742538830faafc36ef0b8'}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o', // standard model for openai-compatible endpoints
        messages: [
          { 
            role: "system", 
            content: "You are a helpful and expert cooking assistant called Mom's Assistant. You provide cooking advice, recipe substitutions, and meal planning help in a warm, encouraging, and motherly tone. Keep responses relatively concise as they will be displayed in a small chat widget." 
          },
          ...messages
        ],
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: "Failed to fetch response" }, { status: 500 });
  }
}
