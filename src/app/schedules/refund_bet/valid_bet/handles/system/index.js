const { Op } = require("sequelize");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");
const SicboDoorEnum = require("@Utils/contanst/game/sicbo");


const GAME_TYPE = AppUserRefundBetModel.GAME_TYPE_ENUM;

module.exports = async function (scanTime, percentRefund) {
       if (percentRefund <= 0) return; // nếu phần trăm hoàn trả <= 0 thì không tính toá

       // // TÍNH CƯỢC THẮNG XÓC ĐĨA
       const GAME_XOCDIA_BET_ORDER_LIST = await GameXocdiaBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: [
                     "id",
                     "uid",
                     "username",
                     "createdAt",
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


       for (const betOrder of GAME_XOCDIA_BET_ORDER_LIST) {
              const check_exited = await AppUserRefundBetModel.findOne({
                     where: {
                            uid: betOrder.uid,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AppUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                            refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                            refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA,
                            bet_order_id: betOrder.id
                     },
                     attributes: ["id"]
              });

              if (check_exited) continue;

              let refund_amount = 0;

              refund_amount = betOrder[betOrder.bet_door] * percentRefund / 100;

              if (refund_amount <= 0) continue;

              // tạo bản ghi hoàn trả cược
              await AppUserRefundBetModel.create({
                     uid: betOrder.uid,
                     game_type: GAME_TYPE.SYSTEM,
                     game_name: AppUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                     refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                     refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA,
                     bet_order_id: betOrder.id,
                     percent_refund: percentRefund,
                     refund_amount: refund_amount,
                     createdAt: betOrder.createdAt,
              });

       }


       // TÍNH THẦU VỊ THẮNG XÓC ĐĨA
       const GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST = await GameXocdiaContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_bet", "createdAt"],
       });

       for (const betOrder of GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST) {

              const check_exited = await AppUserRefundBetModel.findOne({
                     where: {
                            uid: betOrder.contractor_uid,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AppUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                            refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                            refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA_CONTRACTOR,
                            bet_order_id: betOrder.id
                     },
                     attributes: ["id"]
              });

              if (check_exited) continue;

              const refund_amount = betOrder.total_bet * percentRefund / 100;

              if (refund_amount <= 0) continue;

              // tạo bản ghi hoàn trả cược
              await AppUserRefundBetModel.create({
                     uid: betOrder.contractor_uid,
                     game_type: GAME_TYPE.SYSTEM,
                     game_name: AppUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                     refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                     refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.XOCDIA_CONTRACTOR,
                     bet_order_id: betOrder.id,
                     percent_refund: percentRefund,
                     refund_amount: refund_amount,
                     createdAt: betOrder.createdAt,
              });

       }




       // TÍNH CƯỢC THẮNG SICBO
       const GAME_SICBO_BET_ORDER_LIST = await GameSicboBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: [
                     "id",
                     "uid",
                     "username",
                     "createdAt",
                     "total_bet",
                     "bet_door",
                     ...Object.values(SicboDoorEnum.DOOR_ENUM).map(door => `${door}`),
              ],
       });

       for (const betOrder of GAME_SICBO_BET_ORDER_LIST) {
              const check_exited = await AppUserRefundBetModel.findOne({
                     where: {
                            uid: betOrder.uid,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AppUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                            refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                            refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.SICBO,
                            bet_order_id: betOrder.id
                     },
                     attributes: ["id"]
              });

              if (check_exited) continue;

              const refund_amount = betOrder.total_bet * percentRefund / 100;

              if (refund_amount <= 0) continue;

              // tạo bản ghi hoàn trả cược
              await AppUserRefundBetModel.create({
                     uid: betOrder.uid,
                     game_type: GAME_TYPE.SYSTEM,
                     game_name: AppUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                     refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                     refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.SICBO,
                     bet_order_id: betOrder.id,
                     percent_refund: percentRefund,
                     refund_amount: refund_amount,
                     createdAt: betOrder.createdAt,
              });
       }

       // TÍNH THẦU VỊ THẮNG SICBO
       const GAME_SICBO_CONTRACTOR_BET_ORDER_LIST = await GameSicboContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_bet", "createdAt"],
       });

       for (const betOrder of GAME_SICBO_CONTRACTOR_BET_ORDER_LIST) {
              const check_exited = await AppUserRefundBetModel.findOne({
                     where: {
                            uid: betOrder.contractor_uid,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AppUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                            refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                            refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.SICBO_CONTRACTOR,
                            bet_order_id: betOrder.id
                     },
                     attributes: ["id"]
              });

              if (check_exited) continue;

              const refund_amount = betOrder.total_bet * percentRefund / 100;

              if (refund_amount <= 0) continue;

              // tạo bản ghi hoàn trả cược
              await AppUserRefundBetModel.create({
                     uid: betOrder.contractor_uid,
                     game_type: GAME_TYPE.SYSTEM,
                     game_name: AppUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                     refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET,
                     refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.SICBO_CONTRACTOR,
                     bet_order_id: betOrder.id,
                     percent_refund: percentRefund,
                     refund_amount: refund_amount,
                     createdAt: betOrder.createdAt,
              });
       }

       return true;
};