const { Sequelize } = require("sequelize");
const { Op } = require("sequelize");
const { GameXocdiaRoom } = require("@Models/game/xocdia/xocdia_room.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameXocdiaDealerRoomModel } = require("@Models/game/xocdia/dealer_room.model");
const { GameXocdiaRatioConfigModel } = require("@Models/game/xocdia/xocdia_ratio_config.model");
const { GameXocdiaOwnerRoomModel } = require("@Models/game/xocdia/owner_room.model");
const { GameXocdiaPrivateRoomUserModel } = require("@Models/game/xocdia/xocdia_private_room_user.model");
const { GameXocdiaUserModel } = require("@Models/game/xocdia/xocdia_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaContractorRoomModel } = require("@Models/game/xocdia/contractor_room.model");

/*** BALANCE FLUCTUATION ***/
const { GameXocdiaBalanceFluctModel } = require("@Models/game/xocdia/xocdia_balance_fluct.model");

module.exports = {
       GetHistoryBet: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const GameUtils = GAMES["XOCDIA"]["UTIL"];
              const whereCondition = { ...match };

              const [data, total] = await Promise.all([
                     // Lấy dữ liệu tổng hợp theo nhóm
                     GameXocdiaBetOrderModel.findAll({
                            attributes: [
                                   "id",
                                   "room_code",
                                   "session",
                                   "uid",
                                   "username",
                                   "bet_door",
                                   [Sequelize.fn("SUM", Sequelize.col("total_bet")), "total_bet"],
                                   [Sequelize.fn("SUM", Sequelize.col("total_refurn")), "total_refurn"],
                                   [Sequelize.fn("SUM", Sequelize.col("total_win")), "total_win"],

                                   // ✅ Chỉ cộng total_win_real >= 0
                                   [
                                          Sequelize.literal(
                                                 "COALESCE(SUM(CASE WHEN total_win_real >= 0 THEN total_win_real ELSE 0 END), 0)",
                                          ),
                                          "total_win_real",
                                   ],

                                   [Sequelize.fn("SUM", Sequelize.col("total_lose")), "total_lose"],
                                   [Sequelize.fn("SUM", Sequelize.col("total_fee")), "total_fee"],
                                   [Sequelize.fn("MAX", Sequelize.col("is_win")), "is_win"],
                            ],
                            where: whereCondition,
                            group: ["id", "room_code", "session", "uid", "username", "bet_door"],
                            order: [["createdAt", sort]],
                            limit: limit,
                            offset: (page - 1) * limit,
                            raw: true,
                     }).catch((err) => {
                            console.error("Error when fetching data: ", err);
                            return [];
                     }),

                     // Đếm tổng số nhóm
                     GameXocdiaBetOrderModel.findAll({
                            attributes: [[Sequelize.fn("COUNT", Sequelize.col("id")), "total"]],
                            where: whereCondition,
                            group: ["id", "room_code", "session", "uid", "username", "bet_door"],
                            raw: true,
                     })
                            .then((results) => results.length)
                            .catch((err) => {
                                   console.error("Error when counting total records: ", err);
                                   return 0;
                            }),
              ]);

              // Gắn thông tin session cho từng dòng + ép kiểu chuẩn
              const data_success = await Promise.all(
                     data.map(async (bet) => {
                            // kiem tra xem cuoc nay co nguoi thau vi khong
                            bet.contractor = null;
                            bet.contractor = await GameXocdiaContractorBetOrderModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                          bet_order_id: bet.id,
                                   },
                                   attributes: ["id", "contractor_uid", "contractor_username", "total_fee"],
                            });
                            // Ép kiểu chắc chắn cho các field số (do raw: true → có thể là string)
                            bet.total_bet = Number(bet.total_bet || 0);
                            bet.total_refurn = Number(bet.total_refurn || 0);
                            bet.total_win = Number(bet.total_win || 0);
                            bet.total_win_real = Number(bet.total_win_real || 0); // ✅ dòng quan trọng
                            bet.total_lose = Number(bet.total_lose || 0);
                            bet.total_fee = Number(bet.total_fee || 0);
                            bet.total_fee += (bet.contractor) ? Number(bet.contractor.total_fee || 0) : 0;
                            bet.is_win = Number(bet.is_win || 0);

                            // Gắn thông tin phiên
                            let session = await GameXocdiaSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "result_face", "createdAt"],
                            });

                            session = session.get({ plain: true });
                            session.result_text_vi = GameUtils.getWinningDoorsText(session.result);

                            return {
                                   ...bet,
                                   session_data: session,
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
              });
       },
       GetHistoryBetDetailByBetDoor: async function (params) {
              const match = {
                     room_code: params.room_code,
                     session: params.session,
                     uid: params.uid,
                     bet_door: params.bet_door,
              };
              const data = await GameXocdiaBetOrderModel.findAll({
                     where: match,
              });
              const data_success = await Promise.all(
                     data.map(async (bet) => {
                            bet = bet.get({ plain: true });
                            const session = await GameXocdiaSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "result_face", "createdAt"],
                            });
                            return {
                                   ...bet,
                                   session_data: session,
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({ result: data_success });
       },
       GetHistorySesion: async function (page = 1, limit = 10, sort = "DESC", match = {}, assocScopes = []) {
              const [total, data] = await Promise.all([
                     GameXocdiaSessionModel.count({ where: match, distinct }), // Count query
                     GameXocdiaSessionModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                     }),
              ]);
       },
       GetListBalanceFluctRoom: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     GameXocdiaBalanceFluctModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     GameXocdiaBalanceFluctModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetListContractorBet: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes = {},
       ) {
              const whereCondition = { ...match }; // Điều kiện lọc

              // Đếm tổng số nhóm
              const totalGroups = await GameXocdiaContractorBetOrderModel.findAll({
                     attributes: ["contractor_uid", "contractor_username", "room_code", "session"],
                     where: whereCondition,
                     group: ["contractor_uid", "contractor_username", "room_code", "session"],
                     raw: true,
              })
                     .then((results) => results.length)
                     .catch((err) => {
                            console.error("Error when counting (optimized): ", err);
                            return 0;
                     });

              // Lấy data từng nhóm, phân trang
              const data = await GameXocdiaContractorBetOrderModel.findAll({
                     attributes: [
                            "contractor_uid",
                            "contractor_username",
                            "room_code",
                            "session",
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'red4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "red4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'white4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "white4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'red3' THEN total_bet ELSE 0 END"),
                                   ),
                                   "red3",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'white3' THEN total_bet ELSE 0 END"),
                                   ),
                                   "white3",
                            ],
                            [Sequelize.fn("SUM", Sequelize.col("total_win")), "total_win"],
                            [Sequelize.fn("SUM", Sequelize.col("total_lose")), "total_lose"],
                            [Sequelize.fn("SUM", Sequelize.col("total_fee")), "total_fee"],
                     ],
                     where: whereCondition,
                     group: ["contractor_uid", "contractor_username", "room_code", "session"],
                     order: [["session", sort]],
                     limit: limit,
                     offset: (page - 1) * limit,
                     raw: true,
              })
                     .then((results) => results)
                     .catch((err) => {
                            console.error("Error when fetching data: ", err);
                            return [];
                     });

              const data_success = await Promise.all(
                     data.map(async (bet) => {
                            const session = await GameXocdiaSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "result_face", "createdAt"],
                            });
                            return {
                                   ...bet,
                                   session_data: session,
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total: totalGroups,
              });
       },
       GetHistorySesion: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const GameUtils = GAMES["XOCDIA"]["UTIL"];
              const [total, data] = await Promise.all([
                     GameXocdiaSessionModel.count({ where: match, distinct }), // Count query
                     GameXocdiaSessionModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              const data_success = await Promise.all(
                     data.map(async (sesion) => {
                            const plainItem = sesion.get({ plain: true });

                            const [owner, contractor, total_fee, total_fee_contractor, total_win_real] = await Promise.all([
                                   GameXocdiaOwnerRoomModel.findOne({
                                          where: {
                                                 room_code: sesion.room_code,
                                          },
                                          attributes: ["uid", "username"],
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   GameXocdiaContractorRoomModel.findOne({
                                          where: {
                                                 room_code: sesion.room_code,
                                                 session: sesion.session,
                                          },
                                          attributes: ["uid", "username"],
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   GameXocdiaBetOrderModel.sum("total_fee", {
                                          where: {
                                                 session: sesion.session,
                                                 room_code: sesion.room_code,
                                          },
                                   }),
                                   GameXocdiaContractorBetOrderModel.sum("total_fee", {
                                          where: {
                                                 session: sesion.session,
                                                 room_code: sesion.room_code,
                                          },
                                   }),
                                   GameXocdiaBetOrderModel.sum("total_win_real", {
                                          where: {
                                                 session: sesion.session,
                                                 room_code: sesion.room_code,
                                          },
                                   }),
                            ]);

                            return {
                                   ...plainItem,
                                   result_text_vi: GameUtils.getWinningDoorsText(plainItem.result),
                                   owner: owner,
                                   contractor: contractor,
                                   total_fee: (total_fee || 0) + (total_fee_contractor || 0),
                                   total_win_real: total_win_real || 0,
                            };
                     }),
              );

              return RESP_DATA.SUCCESS({
                     result: data_success,
                     page,
                     limit,
                     total,
              });
       },
};
