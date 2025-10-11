const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");

module.exports = {
       getNextSessionId: async (ROOM) => {
              const lastSession = await GameSicboSessionModel.findOne({
                     where: { room_code: ROOM.roomCode },
                     order: [["id", "DESC"]],
                     limit: 1,
              });
              let sessionId; // phiên bắt đầu từ phiên này
              if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PUBLIC) sessionId = 21351;
              if (ROOM.roomType == GameSicboRoom.ROOM_TYPE_ENUM.PRIVATE) sessionId = 32441;

              // nếu không có phiên cuối với mã phòng này
              if (!lastSession) return sessionId;
              if (lastSession) sessionId = lastSession.session + 1;
              return sessionId;
       },
};
