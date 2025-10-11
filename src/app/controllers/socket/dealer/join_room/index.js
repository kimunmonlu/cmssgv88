const { GAME_NAME } = require("@Utils/contanst/game");

module.exports = (ws, data) => {
       if (UTIL.checkMissingKey(data, "game") || UTIL.checkMissingKey(data, "room_code"))
              return ws.red(RESP_DATA.ERROR(400, "Thiếu tham số!", data));

       if (!Object.values(GAME_NAME).includes(data.game.toLowerCase()))
              return ws.red(RESP_DATA.ERROR(400, "Mã game không hợp lệ!", data));

       const GAME = GAMES[data.game.toUpperCase()];

       // console.log(GAME);

       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code]) return ws.red(RESP_DATA.ERROR(400, "Mã phòng không hợp lệ!", data));

       const ROOM = ROOMS[data.room_code];

       // if (ROOM.dealer.ws !== null) return ws.red(RESP_DATA.ERROR(
       //     400,
       //     "The game room has a dealer!",
       //     data
       // ));

       ws.GAME_CODE = data.game.toUpperCase();
       ws.ROOM_CODE = data.room_code;
       ROOM.dealer.ws = ws;

       ws.red(RESP_DATA.SUCCESS(data, "Tham gia phòng thành công!", 200));
       // console.log(ROOM.dealer);
       // console.log(ws, data);
};
