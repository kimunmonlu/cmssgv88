const { Op } = require("sequelize");
const gameApiContanst = require("@Utils/contanst/game_api");
const { findAgentByUserId, findAgentById, findUserById, findUserUidInList } = require("../../utils");
const { AgentProfitModel } = require("@Models/agent/profit/profit.model");
// const { AppUserModel } = require("@Models/app/user/user.model");
// const { AgentUserModel } = require("@Models/agent/user/user.model");
// const { AgentConfigModel } = require("@Models/agent/config/config.model");
// const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");

const GAME_TYPE = AgentProfitModel.GAME_TYPE_ENUM;

module.exports = async function (referralArray, scanTime) {
       const GAME_API_BET_ORDER_LIST = await GameApiBetOrderModel.findAll({
              where: {
                     action: GameApiBetOrderModel.ACTION_ENUM.SETTLED, // da hoan tat giao dich
                     game_type: { // loại game không tính hoa hồng
                            [Op.not]: [
                                   gameApiContanst.GAME_TYPE.LOTTERY,
                                   gameApiContanst.GAME_TYPE.SPORT_BOOK,
                                   gameApiContanst.GAME_TYPE.VIRTUAL_SPORT
                            ]
                     }, // game slot
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "uid", "username", "amount", "product_type", "game_type", "bet_amount", "valid_bet_amount", "prize_amount", "tip_amount", "createdAt"],
       });

       for (const betOrder of GAME_API_BET_ORDER_LIST) {
              if (betOrder.valid_bet_amount <= 0) continue; // Bỏ qua nếu valid_bet_amount = 0
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.uid, referralArray);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, referralArray);
                     if (!agent) continue;

                     const check_exited = await AgentProfitModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.API,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.API,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     const percent_profit = agent.config.percent_game_api;

                     let amount_profit = 0;
                     let profit_by = null;

                     const amount_winlose = betOrder.prize_amount - betOrder.valid_bet_amount;

                     // nếu khách thắng thì đại lý sẽ thua thầu % trên tiền thang của khách
                     if (amount_winlose > 0) {
                            amount_profit = -Math.abs(amount_winlose * percent_profit / 100);
                            profit_by = AgentProfitModel.PROFIT_BY_ENUM.API_WIN;
                     } else if (amount_winlose < 0) {
                            // nếu khách thua thì đại lý sẽ ăn thầu % trên tiền thua của khách
                            amount_profit = Math.abs(amount_winlose) * percent_profit / 100;
                            profit_by = AgentProfitModel.PROFIT_BY_ENUM.API_LOSE;
                     }

                     if (amount_profit == 0) continue;

                     // tim dai ly co id la user_by_referral.referral_uid
                     const create_profit = await AgentProfitModel.create({
                            uid: user_by_referral.referral_uid,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.API,
                            game_name: AgentProfitModel.GAME_NAME_ENUM.API,
                            profit_by: profit_by,
                            bet_order_id: betOrder.id,
                            percent_profit: percent_profit,
                            amount: amount_profit,
                            createdAt: betOrder.createdAt
                     });
              }
       }
       return true;
};
