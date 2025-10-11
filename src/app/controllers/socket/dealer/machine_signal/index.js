const clearSocketDealer = (ws) => {
       ws.close();
};

module.exports = (ws, data) => {
       if (ws.GAME_CODE === null || ws.ROOM_CODE === null) {
              ws.red(RESP_DATA.ERROR(400, "Bạn không ở trong phòng!", data));
              return clearSocketDealer(ws);
       }

       if (UTIL.checkMissingKey(data, "command")) return ws.red(RESP_DATA.ERROR(400, "Thiếu tham số!", data));

       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       if (ROOM.dealer.ws == null) {
              ws.red(RESP_DATA.ERROR(400, "Bạn không ở đây! 1", data));
              return clearSocketDealer(ws);
       }

       if (ROOM.dealer.ws.id !== ws.id) {
              ws.red(RESP_DATA.ERROR(400, "Bạn đang không ở đây! 2", data));
              return clearSocketDealer(ws);
       }

       // check dealer set to room
       if (ROOM.dealer.info == null) {
              return ws.red(RESP_DATA.ERROR(400, "Dealer chưa được thêm vào phòng!", data));
       }

       try {
              require(`./${ws.GAME_CODE.toLowerCase()}`)(ws, data); // Sử dụng require() động
       } catch (error) {
              console.log(error);
              return ws.red(RESP_DATA.ERROR(404, "Module game không tồn tại!", data));
       }
};
