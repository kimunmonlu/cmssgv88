module.exports = (socket) => {
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       GameUtils.removeAdminInAllRoom(GAME.ROOMS, socket);
};
