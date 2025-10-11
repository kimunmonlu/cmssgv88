const { Op } = require("sequelize");
const gameApiContanst = require("@Utils/contanst/game_api");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");
const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { findAgentByUserId, findAgentById, findUserById, findUserUidInList, getAllUserIds } = require("../../../utils");

const GAME_TYPE = AgentUserRefundBetModel.GAME_TYPE_ENUM;

module.exports = async function (scanTime, percentRefund, REFERRAL_ARRAY) {
       if (percentRefund <= 0) return; // nếu phần trăm hoàn trả <= 0 thì không tính toán

       const USER_IDS = getAllUserIds(REFERRAL_ARRAY);

       if (USER_IDS.length === 0) return; // nếu không có user id thì không tính toán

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
                     createdAt: { [Op.gte]: scanTime }, // scan 1h trước
                     uid: { [Op.in]: USER_IDS } // user id trong danh sách user id
              },
              attributes: ["id", "uid", "username", "game_type", "valid_bet_amount", "prize_amount", "createdAt"],
       });

       // console.log("GAME_API_BET_ORDER_LIST: ", GAME_API_BET_ORDER_LIST.length);

       for (const betOrder of GAME_API_BET_ORDER_LIST) {
              if (betOrder.valid_bet_amount <= 0) continue; // Bỏ qua nếu valid_bet_amount = 0

              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.uid, REFERRAL_ARRAY);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, REFERRAL_ARRAY);
                     if (!agent) continue;

                     // console.log("agent: ", agent.username);
                     // console.log("user_by_referral: ", user_by_referral.username);
                     // console.log("====")

                     const check_exited = await AgentUserRefundBetModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.API,
                                   game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.API,
                                   refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                                   refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.API,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     const amount_winlose = Math.abs(betOrder.prize_amount - betOrder.valid_bet_amount); // số tiền thắng/thua - giá trị tuyệt đối
                     const refund_amount = amount_winlose * percentRefund / 100; // số tiền hoàn trả = số tiền thắng/thua * phần trăm hoàn trả

                     if (refund_amount <= 0) continue; // nếu số tiền hoàn trả <= 0 thì không tính toán

                     // tạo bản ghi hoàn trả cược
                     await AgentUserRefundBetModel.create({
                            uid: agent.id,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.API,
                            game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.API,
                            refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.API,
                            bet_order_id: betOrder.id,
                            percent_refund: percentRefund,
                            refund_amount: refund_amount,
                            createdAt: betOrder.createdAt
                     });
              }
       }
       return true;
};
