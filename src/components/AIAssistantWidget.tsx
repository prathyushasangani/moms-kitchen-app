"use client";

import React, { useState, useRef, useEffect } from "react";
import { useAppContext } from "@/context/AppContext";

export default function AIAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { showToast, chatMessages, addChatMessage } = useAppContext();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const toggleOpen = () => setIsOpen(!isOpen);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userContent = input;
    setInput("");
    setIsLoading(true);

    // Save user message in context (fires Firestore write)
    await addChatMessage("user", userContent);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, { role: "user", content: userContent }].map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });
      
      const data = await response.json();
      
      if (data.choices && data.choices.length > 0) {
        const assistantReply = data.choices[0].message.content;
        await addChatMessage("assistant", assistantReply);
      } else {
        throw new Error("Invalid response format");
      }
    } catch (error) {
      console.error(error);
      showToast("Oops, something went wrong connecting to Mom's Assistant.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={toggleOpen}
      className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#E53E3E] to-[#9B2C2C] text-white shadow-xl shadow-[#E53E3E]/40 flex items-center justify-center hover:scale-110 transition-transform z-40 no-print"
      >
        <i className={`fas ${isOpen ? 'fa-times' : 'fa-wand-magic-sparkles'} text-xl`}></i>
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-[350px] sm:w-[400px] max-w-[calc(100vw-3rem)] h-[500px] max-h-[calc(100vh-8rem)] bg-white rounded-3xl shadow-2xl border border-warm-200 flex flex-col overflow-hidden z-40 animate-slideInRight">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#E53E3E] to-[#C53030] p-4 text-white flex items-center gap-3 shrink-0">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-xl">👩‍🍳</span>
            </div>
            <div>
              <h3 className="font-display font-bold">Mom's Assistant</h3>
              <p className="text-xs text-red-100">Ask me anything about cooking!</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 bg-[#FFF8F0]/50 flex flex-col gap-4">
            {chatMessages.length === 0 && (
              <div className="text-center py-8 text-warm-500">
                <span className="text-4xl block mb-2">👋</span>
                <p className="text-sm text-[#B35C00]">Hi! Need help substituting an ingredient or planning a meal?</p>
              </div>
            )}
            
            {chatMessages.map(m => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl p-3 text-sm ${
                  m.role === 'user' 
                    ? 'bg-[#FF8C1A] text-white rounded-br-sm' 
                    : 'bg-white border border-[#FFDDB3] text-[#4D2800] rounded-bl-sm shadow-sm'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}
            
            {isLoading && (
              <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl p-3 bg-white border border-[#FFDDB3] text-[#B35C00] rounded-bl-sm flex items-center gap-2 shadow-sm">
                  <div className="w-2 h-2 rounded-full bg-[#FFA64D] animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-[#FFA64D] animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  <div className="w-2 h-2 rounded-full bg-[#FFA64D] animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 bg-white border-t border-warm-100 shrink-0">
            <form onSubmit={handleSubmit} className="flex items-center gap-2 bg-[#FFF8F0] border border-[#FFDDB3] rounded-full p-1 pl-4">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a cooking question..."
                className="flex-1 bg-transparent border-none outline-none text-sm text-[#4D2800] placeholder-[#FFA64D] py-2"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="w-10 h-10 rounded-full bg-gradient-to-r from-[#F56565] to-[#E53E3E] text-white flex items-center justify-center disabled:opacity-50 transition-opacity shrink-0"
              >
                <i className="fas fa-paper-plane text-xs"></i>
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
