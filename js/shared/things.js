/* Alles, was ein Roboter tragen kann.
   what = der orangene Was-Würfel, der dazu gehört (Namen siehe commands.js). */
const Things = {
  wasser:         { name: "Wasser", icon: "💧", what: "wasser" },
  saatgut:        { name: "Saatgut", icon: "🌰", what: "pflanze" },
  nahrung:        { name: "Nahrung", icon: "🥕", what: "pflanze" },
  pflanzenreste:  { name: "Pflanzenreste", icon: "🍂", what: "pflanze" },
  heilpflanze:    { name: "Heilpflanze", icon: "🌿", what: "pflanze" },
  setzling:       { name: "Setzling", icon: "🌱", what: "pflanze" },
  baumaterial:    { name: "Baumaterial", icon: "🧱", what: "material" },
  rohr:           { name: "Rohrstück", icon: "🔩", what: "material" },
  solarmodul:     { name: "neues Solarmodul", icon: "🔆", what: "technik" },
  altmodul:       { name: "repariertes Solarmodul", icon: "♻️", what: "technik" },
  technik:        { name: "Technik", icon: "⚙️", what: "technik" },
  elektroschrott: { name: "Elektroschrott", icon: "📺", what: "technik" },
  plastik:        { name: "Plastik", icon: "🧴", what: "material" },
  muell:          { name: "Müll", icon: "🗑️", what: "material" },
  recycling:      { name: "Recyclingmaterial", icon: "♻️", what: "material" },
  medizin:        { name: "Medizin", icon: "💊", what: "pflanze" },
  person:         { name: "verletzte Person", icon: "🧍", what: "mensch" },
  tier:           { name: "Tier", icon: "🦊", what: "tier" },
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
  erkannt:   { name: "Plastik, sagt die KI", icon: "🤖" },
  nichts:    { name: "nichts", icon: "·" },
};
