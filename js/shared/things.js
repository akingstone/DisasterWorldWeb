/* Alles, was ein Roboter tragen kann.
   side = Seite des Sammel-Würfels (Gruppe 3), mit der man es aufnimmt und ablädt. */
const Things = {
  wasser:         { name: "Wasser", icon: "💧", side: 1 },
  saatgut:        { name: "Saatgut", icon: "🌰", side: 2 },
  nahrung:        { name: "Nahrung", icon: "🥕", side: 2 },
  heilpflanze:    { name: "Heilpflanze", icon: "🌿", side: 2 },
  setzling:       { name: "Setzling", icon: "🌱", side: 2 },
  baumaterial:    { name: "Baumaterial", icon: "🧱", side: 3 },
  rohr:           { name: "Rohrstück", icon: "🔩", side: 3 },
  solarmodul:     { name: "neues Solarmodul", icon: "🔆", side: 3 },
  altmodul:       { name: "repariertes Solarmodul", icon: "♻️", side: 3 },
  technik:        { name: "Technik", icon: "⚙️", side: 3 },
  elektroschrott: { name: "Elektroschrott", icon: "📺", side: 4 },
  plastik:        { name: "Plastik", icon: "🧴", side: 4 },
  muell:          { name: "Müll", icon: "🗑️", side: 4 },
  recycling:      { name: "Recyclingmaterial", icon: "♻️", side: 4 },
  medizin:        { name: "Medizin", icon: "💊", side: 4 },
  person:         { name: "verletzte Person", icon: "🧍", side: 5 },
  tier:           { name: "Tier", icon: "🦊", side: 6 },
};

/* Marker, die man beim Scannen umdreht. Plastik und Elektroschrott stehen schon oben. */
const Findings = {
  leck:      { name: "ein Leck", icon: "💦" },
  stoerung:  { name: "eine Störung", icon: "⚡" },
  gefahr:    { name: "Gefahr", icon: "🔥" },
  koralle:   { name: "eine Koralle", icon: "🪸" },
  schaden:   { name: "ein beschädigter Uferabschnitt", icon: "🌊" },
  spur:      { name: "eine Spur", icon: "👣" },
  messwert:  { name: "ein Messwert", icon: "🧪" },
  menschen:  { name: "Menschen", icon: "👥" },
  plastik:   { name: "Plastik", icon: "🧴" },
  elektroschrott: { name: "Elektroschrott", icon: "📺" },
  nichts:    { name: "nichts", icon: "·" },
};
