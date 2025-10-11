require("module-alias/register");
const workerpool = require('workerpool');
const { Op } = require("sequelize");
const sequelize = require("../../databases/mysql");
// global.REDIS = require("@Databases/redis");
// global.UTIL = require("@Utils/helper");
// global.OS_TIME = require("@Utils/time");

// const { AppUserModel } = require("@Models/app/user/user.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const gameApiContanst = require("@Utils/contanst/game_api");
const SicboDoorEnum = require("@Utils/contanst/game/sicbo");


async function initConnection() {
       try {
              await sequelize.authenticate();
              // console.log("MySQL connected (worker).");
       } catch (error) {
              console.error("MySQL connection error:", error);
              process.exit(1);
       }
}

const calculate = async (userIds, from, to, game_type) => {
       await initConnection();

       const results = await Promise.all(userIds.map(async (userId) => {
              let TOTAL_WIN = 0;
              let TOTAL_LOSE = 0;
              let TOTAL_FEE = 0;
              let TOTAL_BET = 0;

              if (game_type == "all" || game_type == "game_system") {
                     // TÍNH CƯỢC THẮNG XÓC ĐĨA
                     const GAME_XOCDIA_BET_ORDER_LIST = await GameXocdiaBetOrderModel.findAll({
                            where: {
                                   uid: userId, // thêm điều kiện uid
                                   room_code: "public_1",  // room public
                                   paid: true, // da hoan tat giao dich
                                   createdAt: { [Op.gte]: from, [Op.lte]: to }
                            },
                            attributes: [
                                   "id",
                                   "uid",
                                   "username",
                                   "total_win_real",
                                   "total_fee",
                                   "is_win",
                                   "createdAt",
                                   "room_code",
                                   "total_win",
                                   "total_lose",
                                   "bet_door",
                                   "even",
                                   "even_low",
                                   "even_high",
                                   "odd",
                                   "odd_low",
                                   "odd_high",
                                   "red3",
                                   "red4",
                                   "white3",
                                   "white4"
                            ],
                     });

                     await Promise.all(GAME_XOCDIA_BET_ORDER_LIST.map(async (betOrder) => {
                            if (betOrder.is_win == true) {
                                   TOTAL_WIN += betOrder.total_win_real;
                                   TOTAL_FEE += betOrder.total_fee;
                            } else {
                                   TOTAL_LOSE += betOrder.total_lose;
                            }
                            TOTAL_BET += betOrder[betOrder.bet_door];
                     }));

                     // TÍNH THẦU VỊ THẮNG XÓC ĐĨA
                     const GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST = await GameXocdiaContractorBetOrderModel.findAll({
                            where: {
                                   contractor_uid: userId, // thêm điều kiện uid
                                   room_code: "public_1",  // room public
                                   paid: true, // da hoan tat giao dich
                                   createdAt: { [Op.gte]: from, [Op.lte]: to }
                            },
                            attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_fee", "is_win", "createdAt", "room_code", "total_lose", "bet_door"],
                     });

                     await Promise.all(GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST.map(async (betOrder) => {
                            if (betOrder.is_win == true) {
                                   TOTAL_WIN += betOrder.total_win;
                                   TOTAL_FEE += betOrder.total_fee;
                            } else {
                                   TOTAL_LOSE += betOrder.total_lose;
                                   TOTAL_BET += betOrder.total_lose;
                            }
                     }));


                     // TÍNH CƯỢC THẮNG SICBO
                     const GAME_SICBO_BET_ORDER_LIST = await GameSicboBetOrderModel.findAll({
                            where: {
                                   uid: userId, // thêm điều kiện uid
                                   room_code: "public_1",  // room public
                                   paid: true, // da hoan tat giao dich
                                   createdAt: { [Op.gte]: from, [Op.lte]: to }
                            },
                            attributes: [
                                   "id",
                                   "uid",
                                   "username",
                                   "total_win_real",
                                   "total_fee",
                                   "is_win",
                                   "createdAt",
                                   "room_code",
                                   "total_win",
                                   "total_lose",
                                   "bet_door",
                                   ...Object.values(SicboDoorEnum.DOOR_ENUM).map(door => `${door}`),
                            ],
                     });

                     await Promise.all(GAME_SICBO_BET_ORDER_LIST.map(async (betOrder) => {
                            if (betOrder.is_win == true) {
                                   TOTAL_WIN += betOrder.total_win_real;
                                   TOTAL_FEE += betOrder.total_fee;
                            } else {
                                   TOTAL_LOSE += betOrder.total_lose;
                                   TOTAL_BET += betOrder.total_lose;
                            }
                            TOTAL_BET += betOrder[betOrder.bet_door];
                     }));

                     // TÍNH THẦU VỊ THẮNG SICBO
                     const GAME_SICBO_CONTRACTOR_BET_ORDER_LIST = await GameSicboContractorBetOrderModel.findAll({
                            where: {
                                   contractor_uid: userId, // thêm điều kiện uid
                                   room_code: "public_1",  // room public
                                   paid: true, // da hoan tat giao dich
                                   createdAt: { [Op.gte]: from, [Op.lte]: to }
                            },
                            // attributes: [
                            //        "id",
                            //        "contractor_uid",
                            //        "uid",
                            //        "username",
                            //        "total_win",
                            //        "total_fee",
                            //        "is_win",
                            //        "createdAt",
                            //        "room_code",
                            //        "total_lose",
                            //        "bet_door",
                            //        ...Object.values(SicboDoorEnum.DOOR_ENUM).map(door => `${door}`),
                            // ],
                            attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_fee", "is_win", "createdAt", "room_code", "total_lose", "bet_door"],
                     });

                     await Promise.all(GAME_SICBO_CONTRACTOR_BET_ORDER_LIST.map(async (betOrder) => {
                            if (betOrder.is_win == true) {
                                   TOTAL_WIN += betOrder.total_win;
                                   TOTAL_FEE += betOrder.total_fee;
                            } else {
                                   TOTAL_LOSE += betOrder.total_lose;
                                   TOTAL_BET += betOrder.total_lose;
                            }
                            TOTAL_BET += betOrder[betOrder.bet_door];
                     }));
              }

              if (game_type == "all" || game_type == "game_api" || game_type == "game_lottery" || game_type == "game_sport") {
                     // TÍNH CƯỢC THẮNG API
                     const GAME_API_BET_ORDER_LIST = await GameApiBetOrderModel.findAll({
                            where: {
                                   uid: userId, // thêm điều kiện uid
                                   action: GameApiBetOrderModel.ACTION_ENUM.SETTLED, // da hoan tat giao dich
                                   // game_type: { // loại game không tính hoa hồng
                                   //        [Op.not]: [
                                   //               gameApiContanst.GAME_TYPE.LOTTERY,
                                   //               gameApiContanst.GAME_TYPE.SPORT_BOOK,
                                   //               gameApiContanst.GAME_TYPE.VIRTUAL_SPORT
                                   //        ]
                                   // }, // game slot
                                   createdAt: { [Op.gte]: from, [Op.lte]: to }
                            },
                            attributes: ["id", "uid", "amount", "bet_amount", "valid_bet_amount", "prize_amount", "game_type"],
                     });

                     await Promise.all(GAME_API_BET_ORDER_LIST.map(async (betOrder) => {
                            if (betOrder.valid_bet_amount <= 0) return; // Bỏ qua nếu valid_bet_amount = 0
                            const isGameApi = game_type === "all" || game_type === "game_api";
                            const isGameLottery = game_type === "all" || game_type === "game_lottery";
                            const isGameSport = game_type === "all" || game_type === "game_sport";

                            const isLotteryGame = betOrder.game_type === gameApiContanst.GAME_TYPE.LOTTERY;
                            const isSportGame = betOrder.game_type === gameApiContanst.GAME_TYPE.SPORT_BOOK ||
                                   betOrder.game_type === gameApiContanst.GAME_TYPE.VIRTUAL_SPORT;
                            const isApiGame = !isLotteryGame && !isSportGame;

                            const isLoss = betOrder.amount <= 0;
                            const winAmount = betOrder.prize_amount - betOrder.valid_bet_amount;

                            if ((isGameApi && isApiGame) ||
                                   (isGameLottery && isLotteryGame) ||
                                   (isGameSport && isSportGame)) {
                                   if (isLoss) {
                                          TOTAL_LOSE += betOrder.valid_bet_amount;
                                   } else {
                                          TOTAL_WIN += winAmount;
                                   }
                                   TOTAL_BET += betOrder.valid_bet_amount;
                            }
                     }));

              }

              return {
                     uid: userId,
                     total_win: TOTAL_WIN || 0,
                     total_lose: TOTAL_LOSE || 0,
                     total_fee: TOTAL_FEE || 0,
                     total_bet: TOTAL_BET || 0
              };
       }));

       return results;
}

const calculateMultiByListUserId = async (userIds, from, to, game_type) => {
       await initConnection();

       let TOTAL_WIN = 0;
       let TOTAL_LOSE = 0;
       let TOTAL_FEE = 0;
       let TOTAL_BET = 0;

       if (game_type == "all" || game_type == "game_system") {

              const GAME_XOCDIA_BET_ORDER_LIST = await GameXocdiaBetOrderModel.findAll({
                     where: {
                            uid: { [Op.in]: userIds }, // thêm điều kiện uid
                            room_code: "public_1",  // room public
                            paid: true, // da hoan tat giao dich
                            createdAt: { [Op.gte]: from, [Op.lte]: to }
                     },
                     attributes: [
                            "id",
                            "uid",
                            "username",
                            "total_win_real",
                            "total_fee",
                            "is_win",
                            "createdAt",
                            "room_code", "total_win", "total_lose", "bet_door", "even", "even_low", "even_high", "odd", "odd_low", "odd_high", "red3", "red4", "white3", "white4"],
              });

              await Promise.all(GAME_XOCDIA_BET_ORDER_LIST.map(async (betOrder) => {
                     if (betOrder.is_win == true) {
                            TOTAL_WIN += betOrder.total_win_real; // tien thang da tru phe
                            TOTAL_FEE += betOrder.total_fee;
                     } else {
                            TOTAL_LOSE += betOrder.total_lose;
                     }
                     TOTAL_BET += betOrder[betOrder.bet_door];
              }));

              // TÍNH THẦU VỊ THẮNG XÓC ĐĨA
              const GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST = await GameXocdiaContractorBetOrderModel.findAll({
                     where: {
                            contractor_uid: { [Op.in]: userIds }, // thêm điều kiện uid
                            room_code: "public_1",  // room public
                            paid: true, // da hoan tat giao dich
                            createdAt: { [Op.gte]: from, [Op.lte]: to }
                     },
                     attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_fee", "is_win", "createdAt", "room_code", "total_lose", "bet_door"],
              });

              await Promise.all(GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST.map(async (betOrder) => {
                     if (betOrder.is_win == true) {
                            TOTAL_WIN += betOrder.total_win; // tien thau vị thắng da tru phe
                            TOTAL_FEE += betOrder.total_fee;
                     } else {
                            TOTAL_LOSE += betOrder.total_lose;
                            TOTAL_BET += betOrder.total_lose;
                     }
              }));
       }


       if (game_type == "all" || game_type == "game_api" || game_type == "game_lottery" || game_type == "game_sport") {

              // TÍNH CƯỢC THẮNG API
              const GAME_API_BET_ORDER_LIST = await GameApiBetOrderModel.findAll({
                     where: {
                            uid: { [Op.in]: userIds }, // thêm điều kiện uid
                            action: GameApiBetOrderModel.ACTION_ENUM.SETTLED, // da hoan tat giao dich
                            // game_type: { // loại game không tính hoa hồng
                            //        [Op.not]: [
                            //               gameApiContanst.GAME_TYPE.LOTTERY,
                            //               gameApiContanst.GAME_TYPE.SPORT_BOOK,
                            //               gameApiContanst.GAME_TYPE.VIRTUAL_SPORT
                            //        ]
                            // }, // game slot
                            createdAt: { [Op.gte]: from, [Op.lte]: to }
                     },
                     attributes: ["id", "uid", "amount", "bet_amount", "valid_bet_amount", "prize_amount", "game_type"],
              });

              await Promise.all(GAME_API_BET_ORDER_LIST.map(async (betOrder) => {
                     if (betOrder.valid_bet_amount <= 0) return; // Bỏ qua nếu valid_bet_amount = 0
                     const isGameApi = game_type === "all" || game_type === "game_api";
                     const isGameLottery = game_type === "all" || game_type === "game_lottery";
                     const isGameSport = game_type === "all" || game_type === "game_sport";

                     const isLotteryGame = betOrder.game_type === gameApiContanst.GAME_TYPE.LOTTERY;
                     const isSportGame = betOrder.game_type === gameApiContanst.GAME_TYPE.SPORT_BOOK ||
                            betOrder.game_type === gameApiContanst.GAME_TYPE.VIRTUAL_SPORT;
                     const isApiGame = !isLotteryGame && !isSportGame;

                     const isLoss = betOrder.amount <= 0;
                     const winAmount = betOrder.prize_amount - betOrder.valid_bet_amount;

                     if ((isGameApi && isApiGame) ||
                            (isGameLottery && isLotteryGame) ||
                            (isGameSport && isSportGame)) {

                            if (isLoss) {
                                   TOTAL_LOSE += betOrder.valid_bet_amount;
                            } else {
                                   TOTAL_WIN += winAmount;
                            }
                            TOTAL_BET += betOrder.valid_bet_amount;
                     }
              }));

       }


       return {
              total_win: TOTAL_WIN || 0,
              total_lose: TOTAL_LOSE || 0,
              total_fee: TOTAL_FEE || 0,
              total_bet: TOTAL_BET || 0
       };
}

process.on('exit', async () => {
       await sequelize.close();
});

workerpool.worker({
       calculate,
       calculateMultiByListUserId
});
