/* Liste aller Missionen. Jede Mission hat eine eigene Datei im Ordner missions/. */
const Missions = {
  list: [
    MissionErkundung,
    MissionFabrik, MissionWasserleitung, MissionSolaranlage, MissionGewaechshaus, MissionNotunterkuenfte,
    MissionInternet, MissionFruehwarnsystem, MissionMeer, MissionDeiche, MissionHandel,
    MissionMedizin, MissionRecycling, MissionBegruenen, MissionRationslager,
    MissionSabotage, MissionFrieden, MissionPlanet,
  ],

  byId(id) {
    return this.list.find((mission) => mission.id === id);
  },

  /* Manche Texte hängen von der Zahl der Roboter ab */
  text(text, robotCount) {
    return typeof text === "function" ? text(robotCount) : text;
  },
};
