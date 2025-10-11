// const ActionLocker = require("@Utils/actionLocker");
// const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = async (ws, result, data) => {
       const GAME = GAMES[ws.GAME_CODE.toUpperCase()];
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[ws.ROOM_CODE];

       if (!!ROOM.is_ended) return ws.red(RESP_DATA.SUCCESS(null, "Phòng đã kết thúc!", 500));

       if (ROOM.state !== ROOM.STATE_ENUM.WAIT_RESULT)
              return ws.red(RESP_DATA.SUCCESS(null, "Chưa đến lúc nhập kết quả!", 500));

       // Kiểm tra nếu không có kết quả nào để xóa
       if (ROOM.result_set.length === 0) {
              // Gửi lệnh hiển thị kết quả đang chờ bảng show kết quả máy chọn phím cho dealer đang xem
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
                                                        set_confirm_result: [],
                                                        show_confirm_result: true,
                                                 },
                                          }),
                                   ),
                            );
                     }
              });
              return ws.red(RESP_DATA.SUCCESS(null, "Không có kết quả nào để xóa!", 500));
       }

       // Xóa kết quả xúc xắc gần nhất
       const removedResult = ROOM.result_set.pop();
       console.log("Kết quả đã xóa:", removedResult);
       console.log("Kết quả còn lại:", ROOM.result_set);

       // Gửi lệnh hiển thị kết quả đang chờ bảng show kết quả máy chọn phím cho dealer đang xem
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

       // Thông báo cho dealer biết đã xóa kết quả nào
       const remainingCount = ROOM.result_set.length;
       let message = `Đã xóa kết quả xúc xắc: ${removedResult}`;

       if (remainingCount === 0) {
              message += ". Hiện tại không có kết quả nào!";
       } else if (remainingCount === 1) {
              message += `. Còn lại ${remainingCount} kết quả: ${ROOM.result_set.join(', ')}`;
       } else {
              message += `. Còn lại ${remainingCount} kết quả: ${ROOM.result_set.join(', ')}`;
       }

       return ws.red(RESP_DATA.SUCCESS(null, message, 200));
};
