const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;

       const GAME = GAMES.SICBO;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code]) return;
       const ROOM = ROOMS[data.room_code];

       /****
        * Lấy thông tin dealer set kết quả tới đâu
        * nếu dealer chưa set kết quả mà mất kết nối hoặc tải lại trang thì sẽ phải show ra bảng set kết quả ở lần trước chưa hoàn tất
        ***/

       // Kiểm tra state và dealer đã set đủ kết quả chưa
       // Gửi lệnh hiển thị kết quả đang chờ bảng show kết quả máy chọn phím cho dealer đang xem
       if (ROOM.state == ROOM.STATE_ENUM.WAIT_RESULT && ROOM.result_set.length <= 3) {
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
       }

       // Gửi thông tin phòng

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.roomCode, {
                            get_info_room: {
                                   stream: ROOM.stream,
                                   is_started: ROOM.is_started,
                                   is_ended: ROOM.is_ended,
                                   is_owner_leave: ROOM.is_owner_leave,
                                   is_locked: ROOM.is_locked,
                                   is_expired: ROOM.is_expired,
                                   password_require: ROOM.roomPassword !== null ? true : false,
                                   room_code: ROOM.roomCode,
                                   room_type: ROOM.roomType,
                                   room_name: ROOM.roomName,
                                   room_description: ROOM.roomDesc,
                                   session: ROOM.session,
                                   time_remain: ROOM.currentTime,
                                   maxPlayers: ROOM.maxPlayers,
                                   dealer: ROOM.dealer.info !== null ? ROOM.dealer.info : null,
                                   owner: ROOM.owner.info !== null ? ROOM.owner.info : null,
                                   contractor: ROOM.contractor.info !== null ? ROOM.contractor.info : null,
                                   created_at: ROOM.created_at,
                                   expire_at: ROOM.expire_at,
                                   time_room_expire: ROOM.timeRoomExpire,
                                   player_count: ROOM.getPlayerIngameCount(),
                                   bet: ROOM.bet,
                                   ratio: ROOM.ratio,
                            },
                     }),
              ),
       );
};
