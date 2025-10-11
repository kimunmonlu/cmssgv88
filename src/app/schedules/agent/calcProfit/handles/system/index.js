const { Op } = require("sequelize");
const gameApiContanst = require("@Utils/contanst/game_api");
const { findAgentByUserId, findAgentById, findUserById, findUserUidInList } = require("../../utils");
const { AgentProfitModel } = require("@Models/agent/profit/profit.model");
// const { AppUserModel } = require("@Models/app/user/user.model");
// const { AgentUserModel } = require("@Models/agent/user/user.model");
// const { AgentConfigModel } = require("@Models/agent/config/config.model");
const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
// const { GameApiBetOrderModel } = require("@Models/game_api/bet_order.model");
const { GameSicboBetOrderModel } = require("@Models/game/sicbo/sicbo_bet_order.model");
const { GameSicboContractorBetOrderModel } = require("@Models/game/sicbo/sicbo_contractor_bet_order.model");

const GAME_TYPE = AgentProfitModel.GAME_TYPE_ENUM;

module.exports = async function (referralArray, scanTime) {

       // TÍNH CƯỢC THẮNG XÓC ĐĨA
       const GAME_XOCDIA_BET_ORDER_LIST = await GameXocdiaBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     is_win: true, // da thang cuoc
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "uid", "username", "total_win_real", "total_fee"],
       });

       for (const betOrder of GAME_XOCDIA_BET_ORDER_LIST) {
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.uid, referralArray);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, referralArray);
                     if (!agent) continue;

                     const check_exited = await AgentProfitModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.XOCDIA,
                                   profit_by: AgentProfitModel.PROFIT_BY_ENUM.XOCDIA_WIN,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     const percent_profit = agent.config.percent_game_system;

                     // đại lý ăn trên tiền khách thắng thực chưa trừ phế nhà phát hành
                     if (betOrder.total_win_real > 0) {
                            const amount_profit = (betOrder.total_win_real + betOrder.total_fee) * percent_profit / 100;
                            const profit_by = AgentProfitModel.PROFIT_BY_ENUM.XOCDIA_WIN;

                            // console.log("amount_profit_win_bet_xocdia: ", amount_profit);

                            // tim dai ly co id la user_by_referral.referral_uid
                            const create_profit = await AgentProfitModel.create({
                                   uid: user_by_referral.referral_uid,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.XOCDIA,
                                   profit_by: profit_by,
                                   bet_order_id: betOrder.id,
                                   percent_profit: percent_profit,
                                   amount: amount_profit,
                                   createdAt: betOrder.createdAt
                            });
                     }
              }
       }


       // TÍNH THẦU VỊ THẮNG XÓC ĐĨA
       const GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST = await GameXocdiaContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     is_win: true, // da thang cuoc
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_fee", "createdAt"],
       });

       // console.log("GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST: ", GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST.length);
       for (const betOrder of GAME_XOCDIA_CONTRACTOR_BET_ORDER_LIST) {
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.contractor_uid, referralArray);

              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, referralArray);
                     if (!agent) continue;

                     const check_exited = await AgentProfitModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.XOCDIA,
                                   profit_by: AgentProfitModel.PROFIT_BY_ENUM.XOCDIA_CONTRACTOR_WIN,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     const percent_profit = agent.config.percent_game_system;

                     // đại lý ăn trên tiền khách thắng thầu vị thực chưa trừ phế nhà phát hành
                     if (betOrder.total_win > 0) {

                            const amount_profit = (betOrder.total_win + betOrder.total_fee) * percent_profit / 100;
                            const profit_by = AgentProfitModel.PROFIT_BY_ENUM.XOCDIA_CONTRACTOR_WIN;

                            // tim dai ly co id la user_by_referral.referral_uid
                            const create_profit = await AgentProfitModel.create({
                                   uid: user_by_referral.referral_uid,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.XOCDIA,
                                   profit_by: profit_by,
                                   bet_order_id: betOrder.id,
                                   percent_profit: percent_profit,
                                   amount: amount_profit,
                                   createdAt: betOrder.createdAt
                            });
                     }
              }
       }


       // TÍNH CƯỢC THẮNG SICBO
       const GAME_SICBO_BET_ORDER_LIST = await GameSicboBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     is_win: true, // da thang cuoc
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "uid", "username", "total_win_real", "total_fee"],
       });

       for (const betOrder of GAME_SICBO_BET_ORDER_LIST) {
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.uid, referralArray);
              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, referralArray);
                     if (!agent) continue;

                     const check_exited = await AgentProfitModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.SICBO,
                                   profit_by: AgentProfitModel.PROFIT_BY_ENUM.SICBO_WIN,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });

                     if (check_exited) continue;

                     const percent_profit = agent.config.percent_game_system;

                     if (betOrder.total_win_real > 0) {
                            const amount_profit = (betOrder.total_win_real + betOrder.total_fee) * percent_profit / 100;
                            const profit_by = AgentProfitModel.PROFIT_BY_ENUM.SICBO_WIN;

                            // tim dai ly co id la user_by_referral.referral_uid
                            const create_profit = await AgentProfitModel.create({
                                   uid: user_by_referral.referral_uid,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.SICBO,
                                   profit_by: profit_by,
                                   bet_order_id: betOrder.id,
                                   percent_profit: percent_profit,
                                   amount: amount_profit,
                                   createdAt: betOrder.createdAt
                            });
                     }
              }
       }

       // TÍNH THẦU VỊ THẮNG SICBO
       const GAME_SICBO_CONTRACTOR_BET_ORDER_LIST = await GameSicboContractorBetOrderModel.findAll({
              where: {
                     room_code: "public_1",  // room public
                     paid: true, // da hoan tat giao dich
                     is_win: true, // da thang cuoc
                     createdAt: { [Op.gte]: scanTime } // scan 1h trước
              },
              attributes: ["id", "contractor_uid", "uid", "username", "total_win", "total_fee", "createdAt"],
       });

       for (const betOrder of GAME_SICBO_CONTRACTOR_BET_ORDER_LIST) {
              // neu ban ghi cuoc nay do nguoi dung nay da dang ky qua dai ly thi chon  ban ghi nay
              const user_by_referral = findUserById(betOrder.contractor_uid, referralArray);

              if (user_by_referral) {
                     const agent = findAgentById(user_by_referral.referral_uid, referralArray);
                     if (!agent) continue;

                     const check_exited = await AgentProfitModel.findOne({
                            where: {
                                   uid: agent.id,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.SICBO,
                                   profit_by: AgentProfitModel.PROFIT_BY_ENUM.SICBO_CONTRACTOR_WIN,
                                   bet_order_id: betOrder.id
                            },
                            attributes: ["id"]
                     });
                     if (check_exited) continue;

                     const percent_profit = agent.config.percent_game_system;

                     if (betOrder.total_win > 0) {
                            const amount_profit = (betOrder.total_win + betOrder.total_fee) * percent_profit / 100;
                            const profit_by = AgentProfitModel.PROFIT_BY_ENUM.SICBO_CONTRACTOR_WIN;

                            // tim dai ly co id la user_by_referral.referral_uid
                            const create_profit = await AgentProfitModel.create({
                                   uid: user_by_referral.referral_uid,
                                   user_id: user_by_referral.id,
                                   game_type: GAME_TYPE.SYSTEM,
                                   game_name: AgentProfitModel.GAME_NAME_ENUM.SICBO,
                                   profit_by: profit_by,
                                   bet_order_id: betOrder.id,
                                   percent_profit: percent_profit,
                                   amount: amount_profit,
                                   createdAt: betOrder.createdAt
                            });
                     }
              }
       }
       return true;
};