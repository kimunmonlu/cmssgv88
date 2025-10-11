const ActionLocker = require("@Utils/actionLocker");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = async (ws, result, data) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

       if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT)
              return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc nhập kết quả!", 500));

       // Kiểm tra nếu đã đủ 3 kết quả thì không cho nhập thêm
       if (ROOM.result_set.length >= 3) {
              return ws.red(RESP_DATA.SUCCESS(null, "Đã đủ 3 kết quả xúc xắc! Vui lòng bấm phím 0 để xác nhận hoặc phím 7 để xóa!", 500));
       }

       // Thêm kết quả vào result_set
       ROOM.result_set.push(result);

       // Gửi thông báo cho dealer biết đã nhận kết quả
       ws.red(RESP_DATA.SUCCESS(null, `Đã nhận xúc xắc thứ ${ROOM.result_set.length}: ${result}`, 200));

       // Gửi lệnh hiển thị kết quả đang chờ cho dealer
       Object.values(ROOM.players).forEach((socket) => {
              if (
                     socket &&
                     socket.readyState === 1 &&
                     typeof socket.red === "function" &&
                     socket.account_type == AppUserModel.ACCOUNT_TYPE_ENUM.DEALER
              ) {
                     socket.red(
                            SOCKET_RESP_DATA(
                                   SOCKET_EVENT.GAME,
                                   GameUtils.RESP_DATA(ROOM.roomCode, {
                                          state: ROOM.state,
                                          dealer: {
                                                 set_confirm_result: ROOM.result_set,
                                                 show_confirm_result: true,
                                          },
                                   }),
                            ),
                     );
              }
       });

       // Nếu đã đủ 3 kết quả thì thông báo cho dealer biết có thể xác nhận
       if (ROOM.result_set.length === 3) {
              ws.red(RESP_DATA.SUCCESS(null, "Đã đủ 3 kết quả! Vui lòng bấm phím 0 để xác nhận kết quả!", 200));
       }
};
