const { Op } = require("sequelize");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");
const { findAgentByUserId, findAgentById, findUserById, findUserUidInList, getAllUserIds } = require("../../../utils");

const GAME_TYPE = AgentUserRefundBetModel.GAME_TYPE_ENUM;

module.exports = async function (scanTime, percentRefund, REFERRAL_ARRAY) {
       if (percentRefund <= 0) return; // nếu phần trăm hoàn trả <= 0 thì không tính toá

       const USER_IDS = getAllUserIds(REFERRAL_ARRAY);

       if (USER_IDS.length === 0) return; // nếu không có user id thì không tính toá

       // // TÍNH CƯỢC THẮNG XÓC ĐĨA
       const GAME_XOCDIA_BET_ORDER_LIST = await GameXocdiaBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime }, // scan 1h trước
                     uid: { [Op.in]: USER_IDS } // user id trong danh sách user id
              },
              attributes: [
                     "id",
                     "uid",
                     "username",
                     "createdAt",
                     "total_win_real",
                     "total_lose",
                     "is_win"
              ],
       });


       for (const betOrder of GAME_XOCDIA_BET_ORDER_LIST) {
              const user_by_referral = findUserById(betOrder.uid, REFERRAL_ARRAY);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, REFERRAL_ARRAY);
                     if (!agent) continue;

                     const check_exited = await AgentUserRefundBetModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                                   refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                                   refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     let refund_amount = 0;

                     refund_amount = (betOrder.is_win) ? betOrder.total_win_real * percentRefund / 100 : betOrder.total_lose * percentRefund / 100;

                     if (refund_amount <= 0) continue;

                     // tạo bản ghi hoàn trả cược
                     await AgentUserRefundBetModel.create({
                            uid: agent.id,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                            refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA,
                            bet_order_id: betOrder.id,
                            percent_refund: percentRefund,
                            refund_amount: refund_amount,
                            createdAt: betOrder.createdAt,
                     });
              }
       }

       // TÍNH THẦU VỊ THẮNG XÓC ĐĨA
       const GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST = await GameXocdiaContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime }, // scan 1h trước
                     contractor_uid: { [Op.in]: USER_IDS } // user id trong danh sách user id
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_lose", "is_win", "createdAt"],
       });

       for (const betOrder of GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST) {

              const user_by_referral = findUserById(betOrder.contractor_uid, REFERRAL_ARRAY);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, REFERRAL_ARRAY);
                     if (!agent) continue;

                     const check_exited = await AgentUserRefundBetModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                                   refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                                   refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     let refund_amount = 0;

                     refund_amount = (betOrder.is_win) ? betOrder.total_win * percentRefund / 100 : betOrder.total_lose * percentRefund / 100;

                     if (refund_amount <= 0) continue;

                     // tạo bản ghi hoàn trả cược
                     await AgentUserRefundBetModel.create({
                            uid: agent.id,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.XOCDIA,
                            refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.XOCDIA_CONTRACTOR,
                            bet_order_id: betOrder.id,
                            percent_refund: percentRefund,
                            refund_amount: refund_amount,
                            createdAt: betOrder.createdAt,
                     });
              }
       }


       // TÍNH CƯỢC THẮNG SICBO
       const GAME_SICBO_BET_ORDER_LIST = await GameSicboBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime }, // scan 1h trước
                     uid: { [Op.in]: USER_IDS } // user id trong danh sách user id
              },
              attributes: ["id", "uid", "username", "createdAt", "total_win_real", "total_lose", "is_win"],
       });

       for (const betOrder of GAME_SICBO_BET_ORDER_LIST) {
              const user_by_referral = findUserById(betOrder.uid, REFERRAL_ARRAY);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, REFERRAL_ARRAY);
                     if (!agent) continue;

                     const check_exited = await AgentUserRefundBetModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                                   refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                                   refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.SICBO,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     let refund_amount = 0;

                     refund_amount = (betOrder.is_win) ? betOrder.total_win_real * percentRefund / 100 : betOrder.total_lose * percentRefund / 100;

                     if (refund_amount <= 0) continue;

                     // tạo bản ghi hoàn trả cược
                     await AgentUserRefundBetModel.create({
                            uid: agent.id,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                            refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.SICBO,
                            bet_order_id: betOrder.id,
                            percent_refund: percentRefund,
                            refund_amount: refund_amount,
                            createdAt: betOrder.createdAt,
                     });
              }
       }

       // TÍNH THẦU VỊ THẮNG SICBO

       const GAME_SICBO_CONTRACTOR_BET_ORDER_LIST = await GameSicboContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     createdAt: { [Op.gte]: scanTime }, // scan 1h trước
                     contractor_uid: { [Op.in]: USER_IDS } // user id trong danh sách user id
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_lose", "is_win", "createdAt"],
       });

       for (const betOrder of GAME_SICBO_CONTRACTOR_BET_ORDER_LIST) {
              const user_by_referral = findUserById(betOrder.contractor_uid, REFERRAL_ARRAY);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, REFERRAL_ARRAY);
                     if (!agent) continue;

                     const check_exited = await AgentUserRefundBetModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                                   refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                                   refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.SICBO_CONTRACTOR,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     let refund_amount = 0;

                     refund_amount = (betOrder.is_win) ? betOrder.total_win * percentRefund / 100 : betOrder.total_lose * percentRefund / 100;

                     if (refund_amount <= 0) continue;

                     // tạo bản ghi hoàn trả cược
                     await AgentUserRefundBetModel.create({
                            uid: agent.id,
                            user_id: user_by_referral.id,
                            game_type: GAME_TYPE.SYSTEM,
                            game_name: AgentUserRefundBetModel.GAME_NAME_ENUM.SICBO,
                            refund_type: AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE,
                            refund_by: AgentUserRefundBetModel.REFUND_BY_ENUM.SICBO_CONTRACTOR,
                            bet_order_id: betOrder.id,
                            percent_refund: percentRefund,
                            refund_amount: refund_amount,
                            createdAt: betOrder.createdAt,
                     });
              } else {
                     console.log("REFUND BET: Err: Không tìm thấy user_by_referral");
              }
       }
       return true;
};