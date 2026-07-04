import React from "react";

export default function Tips() {
  const tips = [
    {
      icon: "🧂",
      title: "Salt Timing Matters",
      desc: "Add salt at different stages — a little at the beginning for flavor, adjust at the end. This creates depth instead of just saltiness.",
      color: "bg-warm-100",
    },
    {
      icon: "🫒",
      title: "Hot Pan, Cold Oil",
      desc: "Heat the pan first, then add oil. This prevents sticking and gives a better sear. The oil should shimmer, not smoke.",
      color: "bg-herb-100",
    },
    {
      icon: "🍖",
      title: "Rest Your Meat",
      desc: "Let cooked meat rest for 5-10 minutes before cutting. This redistributes juices and keeps it incredibly tender.",
      color: "bg-spice-100",
    },
    {
      icon: "🧅",
      title: "Don't Crowd the Pan",
      desc: "Overcrowding lowers the temperature and steams food instead of searing it. Cook in batches for that perfect golden crust.",
      color: "bg-yellow-100",
    },
    {
      icon: "🍝",
      title: "Save Pasta Water",
      desc: "That starchy pasta water is liquid gold! Add a splash to your sauce to help it cling to the pasta beautifully.",
      color: "bg-blue-100",
    },
    {
      icon: "🥘",
      title: "Toast Your Spices",
      desc: "Dry-toast whole spices in a hot pan for 30-60 seconds before using. This awakens their essential oils and deepens flavor enormously.",
      color: "bg-purple-100",
    },
  ];

  return (
    <section id="tips" className="py-20 sm:py-28 bg-cream-50 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-spice-100 text-spice-600 text-sm font-semibold mb-4">
            HANDY TIPS
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-warm-900 mb-4">Kitchen Wisdom</h2>
          <p className="text-warm-500 text-lg max-w-2xl mx-auto">
            Little tips and tricks that make a big difference in your cooking.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tips.map((tip, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 border border-warm-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all"
            >
              <div className={`w-12 h-12 rounded-xl ${tip.color} flex items-center justify-center mb-4`}>
                <span className="text-2xl">{tip.icon}</span>
              </div>
              <h3 className="font-display text-lg font-bold text-warm-800 mb-2">{tip.title}</h3>
              <p className="text-warm-500 text-sm leading-relaxed">{tip.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
