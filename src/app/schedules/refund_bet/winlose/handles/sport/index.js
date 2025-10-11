const { Op } = require("sequelize");
const gameApiContanst = require("@Utils/contanst/game_api");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");

const GAME_TYPE = AppUserRefundBetModel.GAME_TYPE_ENUM;

module.exports = async function (scanTime, percentRefund) {
       if (percentRefund <= 0) return; // nếu phần trăm hoàn trả <= 0 thì không tính toá

       const GAME_API_BET_ORDER_LIST = await GameApiBetOrderModel.findAll({
              where: {
                     action: gameApiContanst.BET_ACTION_ENUM.SETTLED, // da hoan tat giao dich
                     // Nếu là sportbook hoặc ảo sport
                     game_type: {
                            [Op.or]: [
                                   gameApiContanst.GAME_TYPE.SPORT_BOOK,
                                   gameApiContanst.GAME_TYPE.VIRTUAL_SPORT
                            ]
                     }, // game sport hoặc ảo sport
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "uid", "username", "game_type", "valid_bet_amount", "prize_amount", "createdAt"],
       });

       for (const betOrder of GAME_API_BET_ORDER_LIST) {
              if (betOrder.valid_bet_amount <= 0) continue; // Bỏ qua nếu valid_bet_amount = 0
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const check_exited = await AppUserRefundBetModel.findOne({
                     where: {
                            uid: betOrder.uid,
                            game_type: GAME_TYPE.SPORT,
                            game_name: AppUserRefundBetModel.GAME_NAME_ENUM.API,
                            refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.API,
                            bet_order_id: betOrder.id
                     },
                     attributes: ["id"]
              });

              if (check_exited) continue;

              const amount_winlose = Math.abs(betOrder.prize_amount - betOrder.valid_bet_amount); // số tiền thắng/thua - giá trị tuyệt đối
              const refund_amount = amount_winlose * percentRefund / 100; // số tiền hoàn trả = số tiền thắng/thua * phần trăm hoàn trả

              if (refund_amount <= 0) continue; // nếu số tiền hoàn trả <= 0 thì không tính toá

              // tạo bản ghi hoàn trả cược
              await AppUserRefundBetModel.create({
                     uid: betOrder.uid,
                     game_type: GAME_TYPE.SPORT,
                     game_name: AppUserRefundBetModel.GAME_NAME_ENUM.API,
                     refund_type: AppUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                     refund_by: AppUserRefundBetModel.REFUND_BY_ENUM.API,
                     bet_order_id: betOrder.id,
                     percent_refund: percentRefund,
                     refund_amount: refund_amount,
                     createdAt: betOrder.createdAt
              });
       }

       return true;
};