const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");

module.exports = {
       GetUserRoomBalance: async (ROOM, uid = null) => {
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     if (uid == null) return 0;
                     const user = await AppUserModel.findOne({
                            where: { id: uid },
                            attributes: ["balance"],
                     });
                     if (!user) return 0;
                     return user.balance || 0;
              }
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     const user = await GameXocdiaPrivateRoomUserModel.findOne({
                            where: { room_code: ROOM.roomCode, uid },
                            attributes: ["balance"],
                     });
                     if (!user) return 0;
                     return user.balance || 0;
              }
       },
       GetContractorRoomBalance: async (ROOM) => {
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     if (ROOM.contractor.info == null) return 0;
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.contractor.info.id },
                            attributes: ["balance"],
                     });
                     if (!user) return 0;
                     return user.balance || 0;
              }
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     let contractorUserId = null;
                     if (ROOM.contractor.info !== null) {
                            contractorUserId = ROOM.contractor.info.id;
                     } else if (ROOM.owner.info !== null) {
                            contractorUserId = ROOM.owner.info.id;
                     }
                     if (contractorUserId == null) return 0;

                     const user = await GameXocdiaPrivateRoomUserModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: contractorUserId,
                            },
                            attributes: ["balance"],
                     });
                     if (!user) return 0;
                     return user.balance || 0;
              }
       },
       setStartBalance: async (ROOM) => {
              // set balance đầu phiên cho người thầu vị
              if (ROOM.contractor.info !== null) {
                     const balance = await module.exports.GetContractorRoomBalance(ROOM);
                     ROOM.contractor.start_balance = balance;
              }
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     if (ROOM.owner.info !== null) {
                            const balance = await module.exports.GetUserRoomBalance(ROOM, ROOM.owner.info.id);
                            ROOM.owner.start_balance = balance;
                     }
              }
       },
};
