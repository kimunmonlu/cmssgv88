const { Op } = require("sequelize");
const ActionLocker = require("@Utils/actionLocker");
const { AppUserModel } = require("@Models/app/user/user.model");
const ContractorService = require("@Services/game/xocdia/contractor.service");
const { GameXocdiaContractorRegisterModel } = require("@Models/game/xocdia/xocdia_contractor_register.model");
const GameXocdiaUserService = require("@Services/game/xocdia/user.service");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");

const GetListContractor = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       // if (socket.UID !== ROOM.owner.info.id) return socket.red(SOCKET_RESP_DATA(
       //     SOCKET_EVENT.NOTIFICATION, {
       //     notify_type: "common",
       //     notify_data: {
       //         type: "error",
       //         message: "Bạn không phải chủ phòng!"
       //     }
       // }));

       const list = await ContractorService.getListContractorRegister(ROOM.roomCode);
       const listNew = list.map((contractor) => {
              return {
                     ...contractor,
                     is_owner: ROOM.owner.info !== null ? contractor.uid === ROOM.owner.info.id : false,
              };
       });

       return socket.red(
              SOCKET_RESP_DATA(
                     SOCKET_EVENT.GAME,
                     GameUtils.RESP_DATA(ROOM.room_code, {
                            contractor: {
                                   get_list: {
                                          is_owner:
                                                 ROOM.owner.info !== null ? socket.UID === ROOM.owner.info.id : false,
                                          data: listNew,
                                   },
                            },
                            room_code: ROOM.roomCode,
                     }),
              ),
       );
};

const RejectContractor = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code") || UTIL.checkMissingKey(data, "request_id")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       if (ROOM.roomType !== GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không phải là phòng riêng!",
                            },
                     }),
              );
       if (socket.UID !== ROOM.owner.info.id)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn không phải chủ phòng!",
                            },
                     }),
              );

       const request = await GameXocdiaContractorRegisterModel.findOne({
              where: { room_code: ROOM.roomCode, id: data.request_id },
              order: [["createdAt", "DESC"]],
       });
       if (!request)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Không tìm thấy yêu cầu!",
                            },
                     }),
              );

       const statusMessages = {
              // [GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE]: "Hủy yêu cầu này sau khi kết thúc phiên!",
              [GameXocdiaContractorRegisterModel.STATUS_ENUM.CANCEL]: "Yêu cầu này đã bị người chơi hủy bỏ!",
              [GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT]: "Yêu cầu này không còn hiệu lực!",
       };

       const message = statusMessages[request.status];
       if (message) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message,
                            },
                     }),
              );
       }

       if (request.status == GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE) {
              request.is_next_cancel = GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.TRUE;
       } else {
              request.status = GameXocdiaContractorRegisterModel.STATUS_ENUM.REJECT;
       }

       request.description = "Chủ phòng hủy bỏ yêu cầu đăng ký của người chơi!";
       await request.save();

       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                     notify_type: "common",
                     notify_data: {
                            type: "success",
                            message: "Đã hủy đăng ký!",
                     },
              }),
       );
};

const RegisterContractor = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       const lockAction = {
              key: `xocdia:user:register_contractor:${ROOM.roomCode}:${socket.UID}`,
              time: 1000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const request = await GameXocdiaContractorRegisterModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   uid: socket.UID,
                            },
                            order: [["createdAt", "DESC"]],
                     });
                     if (request && request.status == GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Bạn hiện đang là người thầu vị!",
                                          },
                                   }),
                            );
                     if (request && request.status == GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "info",
                                                 message: "Bạn đã đăng ký rồi!",
                                          },
                                   }),
                            );

                     const balance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, socket.UID);

                     // Check điều kiện đủ balance
                     let shouldCheckBalance = false;

                     if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PUBLIC) shouldCheckBalance = true;
                     if (ROOM.roomType === GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE) {
                            const isNotOwner = ROOM.owner.info && socket.UID !== ROOM.owner.info.id;
                            if (isNotOwner) shouldCheckBalance = true;
                     }

                     if (shouldCheckBalance && balance < ROOM.contractor_register_require.minimum_balance)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Bạn không đủ điều kiện đăng ký thầu vị!",
                                          },
                                   }),
                            );

                     const createContractorReg = await GameXocdiaContractorRegisterModel.create({
                            room_code: ROOM.roomCode,
                            uid: socket.UID,
                            username: socket.username,
                            is_current: GameXocdiaContractorRegisterModel.IS_CURRENT_ENUM.FALSE,
                            status: GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING,
                            description: "Yêu cầu đăng ký thầu vị!",
                     });

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "info",
                                          message: "Đăng ký thành công!",
                                   },
                            }),
                     );
              },
              lockAction.time,
              false,
       );

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};

const CancelContractor = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       const request = await GameXocdiaContractorRegisterModel.findOne({
              where: {
                     room_code: ROOM.roomCode,
                     uid: socket.UID,
                     status: {
                            [Op.or]: [
                                   GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING,
                                   GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                            ],
                     },
              },
              order: [["createdAt", "DESC"]],
       });

       if (!request)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Không tìm thấy yêu cầu đăng ký!",
                            },
                     }),
              );

       if (request.status == GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE) {
              request.is_next_cancel = GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.TRUE;
       } else {
              request.status = GameXocdiaContractorRegisterModel.STATUS_ENUM.CANCEL;
       }
       request.description = "Người chơi hủy bỏ yêu cầu đăng ký!";
       await request.save();

       return socket.red(
              SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                     notify_type: "common",
                     notify_data: {
                            type: "info",
                            message: "Đã hủy thầu vị từ phiên tiếp theo!",
                     },
              }),
       );
};

const SetContractor = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "room_code") || UTIL.checkMissingKey(data, "request_id")) return;
       const GAME = GAMES.XOCDIA;
       const GameUtils = GAME.UTIL;
       const ROOMS = GAME.ROOMS;
       const ROOM = ROOMS[data.room_code];
       if (!ROOM)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không tồn tại!",
                            },
                     }),
              );

       if (!!ROOM.is_ended) {
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này đã kết thúc!",
                            },
                     }),
              );
       }

       if (ROOM.roomType !== GameXocdiaRoom.ROOM_TYPE_ENUM.PRIVATE)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Phòng này không phải là phòng riêng!",
                            },
                     }),
              );

       if (ROOM.owner.info && socket.UID !== ROOM.owner.info.id)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn không phải chủ phòng!",
                            },
                     }),
              );

       // if (ROOM.state !== ROOM.STATE_ENUM.FINISH) return socket.red(SOCKET_RESP_DATA(
       //     SOCKET_EVENT.NOTIFICATION, {
       //     notify_type: "common",
       //     notify_data: {
       //         type: "error",
       //         message: "Vui lòng chờ phiên chơi kết thúc!"
       //     }
       // }));

       const lockAction = {
              key: `xocdia:user:set_contractor:${ROOM.roomCode}:${socket.UID}`,
              time: 2000, // ms
       };

       const actionHandle = await ActionLocker.lockAndRun(
              lockAction.key,
              async () => {
                     const request = await GameXocdiaContractorRegisterModel.findOne({
                            where: {
                                   room_code: ROOM.roomCode,
                                   id: data.request_id,
                                   status: GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING,
                            },
                            order: [["createdAt", "DESC"]],
                     });
                     if (!request)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Không tìm thấy yêu cầu đăng ký!",
                                          },
                                   }),
                            );

                     if (request.status !== GameXocdiaContractorRegisterModel.STATUS_ENUM.PENDING)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Yêu cầu đăng ký không còn ở trạng thái chờ!",
                                          },
                                   }),
                            );

                     let contractorBalance = await GameXocdiaUserService.GetUserRoomBalance(ROOM, request.uid);
                     if (contractorBalance < ROOM.contractor_register_require.minimum_balance)
                            return socket.red(
                                   SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                          notify_type: "common",
                                          notify_data: {
                                                 type: "error",
                                                 message: "Người chơi này không đủ điều kiện để làm thầu vị!",
                                          },
                                   }),
                            );

                     // cập nhật lại các yêu cầu đã set độ ưu tiên
                     const setRejectPriority = await GameXocdiaContractorRegisterModel.update(
                            {
                                   is_next_priority: GameXocdiaContractorRegisterModel.IS_NEXT_PRIORITY.FALSE,
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          is_next_priority: GameXocdiaContractorRegisterModel.IS_NEXT_PRIORITY.TRUE,
                                   },
                            },
                     );

                     request.is_next_priority = GameXocdiaContractorRegisterModel.IS_NEXT_PRIORITY.TRUE;
                     request.description = "Chủ phòng chỉ định ưu tiên yêu cầu đăng ký của người chơi!";
                     await request.save();

                     // chỉ định người đang làm thầu vị ván sau sẽ bị reject (force - kể cả vẫn đủ điều kiện)
                     const setRejectCurrentContractor = await GameXocdiaContractorRegisterModel.update(
                            {
                                   is_next_cancel: GameXocdiaContractorRegisterModel.IS_NEXT_CANCEL.TRUE,
                            },
                            {
                                   where: {
                                          room_code: ROOM.roomCode,
                                          status: GameXocdiaContractorRegisterModel.STATUS_ENUM.ACTIVE,
                                   },
                            },
                     );

                     // set notify to new contractor
                     MAIN_SOCKET.UTIL.emitTo(
                            ROOM.contractor.info.id,
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: "Ván tới bạn sẽ làm thầu vị!",
                                   },
                            }),
                            ROOM.players,
                     );

                     return socket.red(
                            SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                                   notify_type: "common",
                                   notify_data: {
                                          type: "success",
                                          message: "Đã chỉ định người thầu vị!",
                                   },
                            }),
                     );
              },
              lockAction.time,
              false,
       );

       if (!actionHandle)
              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.NOTIFICATION, {
                            notify_type: "common",
                            notify_data: {
                                   type: "error",
                                   message: "Bạn thao tác quá nhanh!",
                            },
                     }),
              );
};

module.exports = function (socket, data) {
       if (void 0 != data.get_list) GetListContractor(socket, data.get_list);
       if (void 0 != data.reject) RejectContractor(socket, data.reject);
       if (void 0 != data.set) SetContractor(socket, data.set);
       if (void 0 != data.register) RegisterContractor(socket, data.register);
       if (void 0 != data.cancel) CancelContractor(socket, data.cancel);
       // if (void 0 != data.tip) TipDealer(socket, data.tip);
};
