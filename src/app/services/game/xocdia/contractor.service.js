const sequelize = require("@Databases/mysql");
const { Op } = require("sequelize");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { GameXocdiaContractorRegisterModel } = require("@Models/game/xocdia/xocdia_contractor_register.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");

const { GameXocdiaContractorRoomModel } = require("@Models/game/xocdia/contractor_room.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");

const MAX_CONTRACTOR_HOLDING_TIME = {
       TIME: 4,
       UNIT: "hours",
       // TIME: 4,
       // UNIT: 'minutes'
}; // thời gian giữ thời vị tối đa nếu vẫn đủ điều kiện

module.exports = {
       getListContractorRegister: async (roomCode) => {
              const listGet = await GameXocdiaContractorRegisterModel.findAll({
                     where: { room_code: roomCode },
                     order: [
                            ["is_current", "DESC"], // Ưu tiên is_current = 1 (giảm dần)
                            [sequelize.literal(`CASE WHEN status = 'active' THEN 1 ELSE 0 END`), "DESC"], // Ưu tiên trạng thái active
                            ["is_next_priority", "DESC"], // Ưu tiên is_next_priority = 1 (giảm dần) (chỉ định bởi chủ phòng)
                            [sequelize.literal(`CASE WHEN status = 'pending' THEN createdAt END`), "ASC"], // Ưu tiên trạng thái pending
                     ],
              });

              const listGetWithUser = await Promise.all(
                     listGet.map(async (contractorReg) => {
                            contractorReg = contractorReg.get({ plain: true });
                            const user = await AppUserModel.findOne({
                                   where: { id: contractorReg.uid },
                                   attributes: ["nickname"],
                            });
                            return {
                                   ...contractorReg,
                                   nickname: user.nickname,
                            };
                     }),
              );

              return listGetWithUser;
       },
       getListContractorNext: async (ROOM) => {
              // kiểm tra người thầu vị đang hoạt động có yêu cầu dừng làm thầu vị không nếu có thì set thời gian kết thúc làm thầu vị
              const getActiveContractor = await GameXocdiaContractorRegisterModel.findOne({
                     where: {
                            room_code: ROOM.roomCode,
                            status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                     },
              });
              if (
                     getActiveContractor !== null &&
                     getActiveContractor.is_next_cancel == GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.TRUE
              ) {
                     // getActiveContractor.before_balance = getActiveContractor.balance;
                     getActiveContractor.after_balance = await GameXocdiaUserService.GetUserRoomBalance(
                            ROOM,
                            getActiveContractor.uid,
                     );
                     getActiveContractor.end_time = OS_TIME();
                     await getActiveContractor.save();
              }

              // hủy bỏ các yêu cầu đang hoạt động và đã được đăng ký xin được hủy thầu vị từ phiên tiếp theo
              const getListNextCancel = await GameXocdiaContractorRegisterModel.update(
                     {
                            is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.FALSE,
                            status: GameXocdiaContractorRegisterModel.STATUS_ENUM.CANCEL,
                     },
                     {
                            where: {
                                   room_code: ROOM.roomCode,
                                   is_next_cancel: GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.TRUE,
                            },
                     },
              );

              const listGet = await GameXocdiaContractorRegisterModel.findAll({
                     where: {
                            room_code: ROOM.roomCode,
                            status: { [Op.or]: ["active", "pending"] },
                     },
                     order: [
                            ["is_next_priority", "DESC"], // Ưu tiên is_next_priority = 1 (giảm dần) (chỉ định bởi chủ phòng)
                            ["is_current", "DESC"], // Ưu tiên is_current = 1 (giảm dần)
                            [sequelize.literal(`CASE WHEN status = 'active' THEN 1 ELSE 0 END`), "DESC"], // Ưu tiên trạng thái active
                            [
                                   sequelize.literal(`CASE WHEN status = 'pending' THEN createdAt END`),
                                   "ASC", // Với các bản ghi pending, sắp xếp tăng dần theo createdAt
                            ],
                     ],
              });
              return listGet;
       },
       setNextContractor: async (ROOM) => {
              const GameUtils = GAMES.XOCDIA.UTIL;
              // console.log(ROOM);
              let userContractor = null; // người thầu vị tiếp theo là ai

              // lấy danh sách người thầu vị tiếp theo
              const listNextContractor = await module.exports.getListContractorNext(ROOM);

              // nếu không có ai đăng ký thầu vị, thì set owner làm người thầu vị
              if (listNextContractor.length <= 0 && ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     // set owner làm người thầu vị
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                            attributes: ["id", "username", "nickname", "balance"],
                     });
                     const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, ROOM.owner.info.id);
                     user.balance = currentBalance;
                     await GameXocdiaContractorRegisterModel.update(
                            {
                                   is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.TRUE,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                   is_next_cancel: GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.FALSE,
                                   is_next_priority: GameXocdiaContractorRegisterModel.IS_NEXT_PRIORITY.FALSE,
                                   // phòng riêng không có giơi hạn thời gian làm thầu vị
                                   // end_holding_time: OS_TIME().add(MAX_CONTRACTOR_HOLDING_TIME, 'hours')
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: ROOM.owner.info.id,
                                   },
                            },
                     );
                     await GameXocdiaContractorRoomModel.create({
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            uid: ROOM.owner.info.id,
                            username: ROOM.owner.info.username,
                            before_balance: currentBalance,
                            after_balance: currentBalance,
                     });

                     userContractor = user;
                     return userContractor;
              }

              const nextContractorValid = await Promise.all(
                     listNextContractor.map(async (contractorReg) => {
                            const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(
                                   ROOM,
                                   contractorReg.uid,
                            );
                            const isValid =
                                   currentBalance >= ROOM.contractor_register_require.balance_maintained ? true : false;

                            // nếu người thầu vị đang active và không hợp lệ, thì cập nhật lại after_balance trước khi out
                            if (contractorReg.status === GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE) {
                                   if (!isValid) {
                                          contractorReg.end_time = OS_TIME();
                                          contractorReg.after_balance = currentBalance;
                                          await contractorReg.save();
                                   }
                            }

                            return {
                                   id: contractorReg.id,
                                   room_code: contractorReg.room_code,
                                   uid: contractorReg.uid,
                                   username: contractorReg.username,
                                   isCurrent: contractorReg.is_current,
                                   status: contractorReg.status,
                                   createdAt: contractorReg.createdAt,
                                   updatedAt: contractorReg.updatedAt,
                                   balance: currentBalance,
                                   isValid,
                            };
                     }),
              );

              let hasNewContractor = false;
              let newContractorUsername = null;
              let newContractorId = null;
              let listUpdateContractorReg = [];

              for (const contractorReg of nextContractorValid) {
                     // nếu người thầu vị không hợp lệ, thì bỏ qua (reject vì không đủ điều kiện)
                     if (!contractorReg.isValid) {
                            listUpdateContractorReg.push({
                                   id: contractorReg.id,
                                   room_code: contractorReg.room_code,
                                   is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.FALSE,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT,
                            });
                            continue;
                     }

                     // nếu người thầu vị hợp lệ, thì cập nhật lại status và is_current
                     if (contractorReg.isValid) {
                            hasNewContractor = true;
                            newContractorUsername = contractorReg.username;
                            newContractorId = contractorReg.uid;

                            const contractorInfo = await AppUserModel.findOne({
                                   where: { id: contractorReg.uid },
                                   attributes: ["id", "username", "nickname", "balance"],
                            });
                            contractorInfo.balance = contractorReg.balance;
                            listUpdateContractorReg.push({
                                   id: contractorReg.id,
                                   room_code: contractorReg.room_code,
                                   is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.TRUE,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                            });
                            break;
                     }
              }

              // cập nhật lại status, is_current của các người thầu vị còn lại
              await Promise.all(
                     listUpdateContractorReg.map(async (contractorReg) => {
                            await GameXocdiaContractorRegisterModel.update(
                                   {
                                          is_current: contractorReg.is_current,
                                          status: contractorReg.status,
                                   },
                                   { where: { id: contractorReg.id } },
                            );
                     }),
              );

              // nếu đã có người thầu vị mới, thì cập nhật lại người thầu vị mới
              if (hasNewContractor) {
                     const user = await AppUserModel.findOne({
                            where: { id: newContractorId },
                            attributes: ["id", "username", "nickname", "balance"],
                     });

                     const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, newContractorId);
                     user.balance = currentBalance;
                     await GameXocdiaContractorRoomModel.create({
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            uid: newContractorId,
                            username: newContractorUsername,
                            before_balance: currentBalance,
                            after_balance: currentBalance,
                     });
                     userContractor = user;
                     return userContractor;
              }

              // trong trường hợp phòng public, nếu không có người thầu vị mới, thì set người thầu vị là null
              if (!hasNewContractor && ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                     userContractor = null;
                     return userContractor;
              }

              // trong trường hợp phòng private, nếu không có người thầu vị hợp lệ, thì mặc định người thầu vị hợp lệ là owner
              if (!hasNewContractor && ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     const user = await AppUserModel.findOne({
                            where: { id: ROOM.owner.info.id },
                            attributes: ["id", "username", "nickname", "balance"],
                     });
                     const currentBalance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, ROOM.owner.info.id);
                     user.balance = currentBalance;
                     await GameXocdiaContractorRegisterModel.update(
                            {
                                   is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.TRUE,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: ROOM.owner.info.id,
                                   },
                            },
                     );
                     await GameXocdiaContractorRoomModel.create({
                            room_code: ROOM.roomCode,
                            session: ROOM.session,
                            uid: ROOM.owner.info.id,
                            username: ROOM.owner.info.username,
                            before_balance: currentBalance,
                            after_balance: currentBalance,
                     });
                     userContractor = user;
                     return userContractor;
              }

              return userContractor;
       },
       /*** thời gian kết thúc làm thầu vị tối đa
        * lúc này newContractor chính là người thầu vị hiện tại và đang active trong phòng
        */
       setTimeHoldingContractor: async (ROOM, newContractor = null) => {
              if (newContractor == null) return;
              if (newContractor !== null) {
                     // chỉ đối với phòng public
                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                            const activeContractor = await GameXocdiaContractorRegisterModel.findOne({
                                   where: {
                                          room_code: ROOM.roomCode,
                                          uid: newContractor.id,
                                          status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                   },
                            });
                            if (activeContractor !== null && activeContractor.end_holding_time == null) {
                                   if (activeContractor.start_time == null) {
                                          activeContractor.start_time = OS_TIME();
                                          activeContractor.before_balance =
                                                 await GameXocdiaUserService.GetUserRoomBalance(
                                                        ROOM,
                                                        activeContractor.uid,
                                                 );
                                   }
                                   activeContractor.end_holding_time = OS_TIME().add(
                                          ROOM.contractor_time_holding || MAX_CONTRACTOR_HOLDING_TIME.TIME,
                                          MAX_CONTRACTOR_HOLDING_TIME.UNIT,
                                   );
                                   await activeContractor.save();
                            }
                     }
              }
              if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                     const activeContractor = await GameXocdiaContractorRegisterModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: newContractor.id,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                            },
                     });
                     if (activeContractor !== null) {
                            if (activeContractor.start_time == null) {
                                   activeContractor.start_time = OS_TIME();
                                   activeContractor.before_balance = await GameXocdiaUserService.GetUserRoomBalance(
                                          ROOM,
                                          activeContractor.uid,
                                   );
                            }
                            await activeContractor.save();
                     }
              }
       },
       /*** reject người thầu vị cũ nếu đang active nhưng hết thời gian giữ thầu vị */
       setRejectContractorByTimeHolding: async (ROOM) => {
              try {
                     async function rejectContractor(activeContractor, description = "") {
                            try {
                                   await GameXocdiaContractorRegisterModel.update(
                                          {
                                                 status: GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT,
                                                 end_time: OS_TIME(),
                                                 after_balance: await GameXocdiaUserService.GetUserRoomBalance(
                                                        ROOM,
                                                        activeContractor.uid,
                                                 ),
                                                 description,
                                          },
                                          {
                                                 where: {
                                                        room_code: ROOM.roomCode,
                                                        id: activeContractor.id,
                                                        status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                                 },
                                          },
                                   );
                            } catch (error) {
                                   console.error(`Error rejecting contractor ${activeContractor.id}:`, error);
                                   throw error;
                            }
                     }

                     // chỉ đối với phòng public
                     if (ROOM.roomType == GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) {
                            try {
                                   const activeContractor = await GameXocdiaContractorRegisterModel.findOne({
                                          where: {
                                                 room_code: ROOM.roomCode,
                                                 status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                          },
                                   });

                                   if (activeContractor !== null && activeContractor.end_holding_time !== null) {
                                          const now = OS_TIME();
                                          const endHoldingTime = OS_TIME(activeContractor.end_holding_time);

                                          if (!endHoldingTime.isValid()) {
                                                 // không hợp lệ reject người thầu vị cũ
                                                 await rejectContractor(
                                                        activeContractor,
                                                        "Reject vì thời gian giữ thầu vị không hợp lệ",
                                                 );
                                                 return;
                                          }

                                          // hết thời gian giữ thầu vị
                                          if (now.unix() >= endHoldingTime.unix()) {
                                                 // reject người thầu vị cũ
                                                 await rejectContractor(
                                                        activeContractor,
                                                        "Reject vì hết thời gian giữ thầu vị",
                                                 );
                                                 return;
                                          }
                                   }
                            } catch (error) {
                                   console.error("Error in finding or processing active contractor:", error);
                                   throw error;
                            }
                     }
              } catch (error) {
                     console.error("Error in setRejectContractorByTimeHolding:", error);
              }
       },

       /*** Lấy thắng thua thầu vị theo khoảng thời gian làm thầu vị */
       getContractorProfitByContractorUid: async (
              roomCode = null,
              contractorUid = null,
              startDate = null,
              endDate = null,
       ) => {
              const listBet = await GameXocdiaContractorBetOrderModel.findAll({
                     where: {
                            room_code: roomCode,
                            contractor_uid: contractorUid,
                            createdAt: { [Op.between]: [startDate, endDate] },
                     },
              });

              return {
                     total_bet: listBet.reduce((acc, bet) => acc + bet.total_bet, 0),
                     total_win: listBet.reduce((acc, bet) => acc + bet.total_win, 0),
                     total_lose: listBet.reduce((acc, bet) => acc + bet.total_lose, 0),
                     total_fee: listBet.reduce((acc, bet) => acc + bet.total_fee, 0),
              };
       },
};
