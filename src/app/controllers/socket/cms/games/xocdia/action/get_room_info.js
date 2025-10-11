module.exports = (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;

       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;

       if (!ROOMS[data.room_code]) return;
       const ROOM = ROOMS[data.room_code];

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
                                   state: ROOM.state,
                                   maxPlayers: ROOM.maxPlayers,
                                   dealer: ROOM.dealer.info !== null ? ROOM.dealer.info : null,
                                   owner: ROOM.owner.info !== null ? ROOM.owner.info : null,
                                   contractor: ROOM.contractor.info !== null ? ROOM.contractor.info : null,
                                   created_at: ROOM.created_at,
                                   expire_at: ROOM.expire_at,
                                   time_room_expire: ROOM.timeRoomExpire,
                                   player_count: ROOM.getPlayerIngameCount(true),
                                   bet: ROOM.bet,
                                   ratio: ROOM.ratio,
                            },
                     }),
              ),
       );
};
