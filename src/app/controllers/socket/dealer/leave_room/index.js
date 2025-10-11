const clearSocketDealer = (ws) => {
       ws.close();
};

module.exports = (ws, data) => {
       if (ws.GAME_CODE === null || ws.ROOM_CODE === null) {
              ws.red(RESP_DATA.ERROR(400, "Bạn không ở trong phòng!", data));
              return clearSocketDealer(ws);
       }

       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];

       // console.log(GAME);

       const ROOMS = GAME.ROOMS;

       if (!ROOMS[ws.ROOM_CODE]) {
              ws.red(RESP_DATA.ERROR(400, "Phòng không hợp lệ hoặc phòng không còn tồn tại!", data));
              return clearSocketDealer(ws);
       }

       const ROOM = ROOMS[ws.ROOM_CODE];

       if (ROOM.dealer.ws == null) {
              ws.red(RESP_DATA.ERROR(400, "Bạn không ở đây! 1", data));
              return clearSocketDealer(ws);
       }

       if (ROOM.dealer.ws.id !== ws.id) {
              ws.red(RESP_DATA.ERROR(400, "Bạn đang không ở đây! 2", data));
              return clearSocketDealer(ws);
       }

       ROOM.dealer.ws = null;

       ws.red(RESP_DATA.SUCCESS(data, "Rời phòng thành công!", 200));

       return clearSocketDealer(ws);
       // console.log(ws, data);
};
