require("module-alias/register");
const { Op } = require("sequelize");
const { AppSettingModel } = require("@Models/setting/setting.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");

module.exports = async () => {
       const [refundBetStatus, refundByPeriodTime, refundBetAgentAtHour, refundBetAgentType] = await Promise.all([
              AppSettingModel.getConfigFromDB("refund_bet_agent_status"),
              AppSettingModel.getConfigFromDB("refund_bet_agent_by_period_time"),
              AppSettingModel.getConfigFromDB("refund_bet_agent_at_hour"),
              AppSettingModel.getConfigFromDB("refund_bet_agent_type"),
       ]);

       if (refundBetStatus.value != "on") return;

       // check đúng giờ chưa
       if (OS_TIME().format("HH:mm") != refundBetAgentAtHour.value) return;

       if (refundByPeriodTime.value == "weekly") {
              if (OS_TIME().format("dddd") !== "Monday") {
                     return console.log("REFUND AGENT BET: Err: Chưa đến ngày trả thưởng");
              }
       } else if (refundByPeriodTime.value == "daily") {
              if (OS_TIME().format("HH:mm") != refundBetAgentAtHour.value) {
                     return console.log("REFUND AGENT BET: Err: Chưa đến giờ trả thưởng");
              }
       } else {
              return console.log("REFUND AGENT BET: Err: Không xác định được khoảng thời gian trả thưởng");
       }

       let scanTime = (refundByPeriodTime.value == "daily") ? OS_TIME().subtract(1, "day") : OS_TIME().subtract(1, "week");
       let refundBetAgentTypeQ = refundBetAgentType.value == "valid_bet" ? AgentUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET : AgentUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE;

       const refundBetList = await AgentUserRefundBetModel.findAll({
              where: {
                     createdAt: { [Op.gte]: scanTime },
                     refund_type: refundBetAgentTypeQ,
                     status: AgentUserRefundBetModel.REFUND_STATUS_ENUM.PENDING,
              }
       });

       let ObjRefundBet = {};

       for (let refundBet of refundBetList) {
              if (!ObjRefundBet[refundBet.uid]) {
                     ObjRefundBet[refundBet.uid] = {
                            game_system: 0,
                            game_api: 0,
                            game_lottery: 0,
                            game_sport: 0,
                     };
              }
              ObjRefundBet[refundBet.uid][refundBet.game_type] += refundBet.refund_amount;
              // update refund_time
              refundBet.refund_time = OS_TIME();
              refundBet.status = AgentUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS;
              refundBet.save();
       }

       console.log("REFUND AGENT BET: ObjRefundBet: ", ObjRefundBet);
       console.log("=======================");

       for (let uid in ObjRefundBet) {
              let refundBet = ObjRefundBet[uid];
              let refundAmount = refundBet.game_system + refundBet.game_api + refundBet.game_lottery + refundBet.game_sport;

              if (refundAmount > 0) {
                     let user = await AgentUserModel.findOne({
                            where: { id: uid },
                            attributes: ["id", "username", "balance"],
                     });

                     if (!user) continue;

                     user.balance += refundAmount;
                     user.save();
              }
       }
}
