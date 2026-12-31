/* Lädt die Dateien aus js/shared/ in der Reihenfolge, in der index.html sie einbindet. */
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const files = [...html.matchAll(/src="(js\/shared\/[^"]+)"/g)].map((match) => match[1]);
const code = files.map((file) => fs.readFileSync(path.join(root, file), "utf8")).join("\n");

module.exports = vm.runInThisContext(
  `(() => { ${code}\nreturn { GameMap, Heroes, Things, Rules, Commands, Actions, Disasters, Engine, Missions, MissionTools, Planner }; })()`);
