module.exports = (socket) => {
       const GAME = GAMES.SICBO;
       const GameUtils = GAME.UTIL;
       GameUtils.removeAdminInAllRoom(GAME.ROOMS, socket);
};
