const { Sequelize } = require("sequelize");
const { Op } = require("sequelize");
const { GameSicboRoom } = require("@Models/game/sicbo/sicbo_room.model");
const { GameSicboSessionModel } = require("@Models/game/sicbo/sicbo_session.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");
const { GameSicboDealerRoomModel } = require("@Models/game/sicbo/sicbo_dealer_room.model");
const { GameSicboRatioConfigModel } = require("@Models/game/sicbo/sicbo_ratio_config.model");
const { GameSicboOwnerRoomModel } = require("@Models/game/sicbo/sicbo_owner_room.model");
const { GameSicboPrivateRoomUserModel } = require("@Models/game/sicbo/sicbo_private_room_user.model");
const { GameSicboUserModel } = require("@Models/game/sicbo/sicbo_user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { GameSicboContractorRoomModel } = require("@Models/game/sicbo/sicbo_contractor_room.model");

/*** BALANCE FLUCTUATION ***/
const { GameSicboBalanceFluctModel } = require("@Models/game/sicbo/sicbo_balance_fluct.model");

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
              const GameUtils = GAMES["SICBO"]["UTIL"];
              const whereCondition = { ...match };

              const [data, total] = await Promise.all([
                     // Lấy dữ liệu tổng hợp theo nhóm
                     GameSicboBetOrderModel.findAll({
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
                            group: ["room_code", "session", "uid", "username", "bet_door"],
                            order: [["createdAt", sort]],
                            limit: limit,
                            offset: (page - 1) * limit,
                            raw: true,
                     }).catch((err) => {
                            console.error("Error when fetching data: ", err);
                            return [];
                     }),

                     // Đếm tổng số nhóm
                     GameSicboBetOrderModel.findAll({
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
                            bet.contractor = await GameSicboContractorBetOrderModel.findOne({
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
                            let session = await GameSicboSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "createdAt"],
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
              const data = await GameSicboBetOrderModel.findAll({
                     where: match,
              });
              const data_success = await Promise.all(
                     data.map(async (bet) => {
                            bet = bet.get({ plain: true });
                            const session = await GameSicboSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "createdAt"],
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
                     GameSicboSessionModel.count({ where: match, distinct }), // Count query
                     GameSicboSessionModel.scope(assocScopes).findAll({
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
                     GameSicboBalanceFluctModel.count({
                            where: match,
                            distinct,
                     }), // Count query
                     GameSicboBalanceFluctModel.scope(assocScopes).findAll({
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
              const totalGroups = await GameSicboContractorBetOrderModel.findAll({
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
              const data = await GameSicboContractorBetOrderModel.findAll({
                     attributes: [
                            "contractor_uid",
                            "contractor_username",
                            "room_code",
                            "session",
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_5' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_5",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_6' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_6",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_7' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_7",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_8' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_8",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_9' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_9",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_10' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_10",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_11' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_11",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_12' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_12",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_13' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_13",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_14' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_14",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_15' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_15",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_16' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_16",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'sum_17' THEN total_bet ELSE 0 END"),
                                   ),
                                   "sum_17",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_any' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_any",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_1' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_1",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_2' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_2",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_3' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_3",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_5' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_5",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'triple_6' THEN total_bet ELSE 0 END"),
                                   ),
                                   "triple_6",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_1' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_1",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_2' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_2",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_3' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_3",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_5' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_5",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'double_6' THEN total_bet ELSE 0 END"),
                                   ),
                                   "double_6",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_1' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_1",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_2' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_2",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_3' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_3",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_4' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_4",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_5' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_5",
                            ],
                            [
                                   Sequelize.fn(
                                          "SUM",
                                          Sequelize.literal("CASE WHEN bet_door = 'single_6' THEN total_bet ELSE 0 END"),
                                   ),
                                   "single_6",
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
                            const session = await GameSicboSessionModel.findOne({
                                   where: {
                                          session: bet.session,
                                          room_code: bet.room_code,
                                   },
                                   attributes: ["id", "session", "result", "result_text", "createdAt"],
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
              const GameUtils = GAMES["SICBO"]["UTIL"];
              const [total, data] = await Promise.all([
                     GameSicboSessionModel.count({ where: match, distinct }), // Count query
                     GameSicboSessionModel.scope(assocScopes).findAll({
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
                                   GameSicboOwnerRoomModel.findOne({
                                          where: {
                                                 room_code: sesion.room_code,
                                          },
                                          attributes: ["uid", "username"],
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   GameSicboContractorRoomModel.findOne({
                                          where: {
                                                 room_code: sesion.room_code,
                                                 session: sesion.session,
                                          },
                                          attributes: ["uid", "username"],
                                          order: [["createdAt", "DESC"]],
                                   }),
                                   GameSicboBetOrderModel.sum("total_fee", {
                                          where: {
                                                 session: sesion.session,
                                                 room_code: sesion.room_code,
                                          },
                                   }),
                                   GameSicboContractorBetOrderModel.sum("total_fee", {
                                          where: {
                                                 session: sesion.session,
                                                 room_code: sesion.room_code,
                                          },
                                   }),
                                   GameSicboBetOrderModel.sum("total_win_real", {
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
