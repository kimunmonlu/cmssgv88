require("module-alias/register");
const { Op } = require("sequelize");
const { AppSettingModel } = require("@Models/setting/setting.model");
const { AppUserRefundBetModel } = require("@Models/app/refund_bet/refund_bet.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");

module.exports = async () => {
       const [refundBetStatus, refundByPeriodTime, refundBetUserAtHour, refundBetUserType] = await Promise.all([
              AppSettingModel.getConfigFromDB("refund_bet_user_status"),
              AppSettingModel.getConfigFromDB("refund_bet_user_by_period_time"),
              AppSettingModel.getConfigFromDB("refund_bet_user_at_hour"),
              AppSettingModel.getConfigFromDB("refund_bet_user_type"),
       ]);

       if (refundBetStatus.value != "on") return;

       // check đúng giờ chưa
       if (OS_TIME().format("HH:mm") != refundBetUserAtHour.value) return;

       if (refundByPeriodTime.value == "weekly") {
              if (OS_TIME().format("dddd") !== "Monday") {
                     return console.log("REFUND USER BET: Err: Chưa đến ngày trả thưởng");
              }
       } else if (refundByPeriodTime.value == "daily") {
              if (OS_TIME().format("HH:mm") != refundBetUserAtHour.value) {
                     return console.log("REFUND USER BET: Err: Chưa đến giờ trả thưởng");
              }
       } else {
              return console.log("REFUND USER BET: Err: Không xác định được khoảng thời gian trả thưởng");
       }

       let scanTime = (refundByPeriodTime.value == "daily") ? OS_TIME().subtract(1, "day") : OS_TIME().subtract(1, "week");
       let refundBetUserTypeQ = refundBetUserType.value == "valid_bet" ? AppUserRefundBetModel.REFUND_TYPE_ENUM.VALID_BET : AppUserRefundBetModel.REFUND_TYPE_ENUM.WIN_LOSE;

       const refundBetList = await AppUserRefundBetModel.findAll({
              where: {
                     createdAt: { [Op.gte]: scanTime },
                     refund_type: refundBetUserTypeQ,
                     status: AppUserRefundBetModel.REFUND_STATUS_ENUM.PENDING,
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
              refundBet.status = AppUserRefundBetModel.REFUND_STATUS_ENUM.SUCCESS;
              refundBet.save();
       }


       console.log("REFUND USER BET: ObjRefundBet: ", ObjRefundBet);
       console.log("=======================");

       for (let uid in ObjRefundBet) {
              let refundBet = ObjRefundBet[uid];
              let refundAmount = refundBet.game_system + refundBet.game_api + refundBet.game_lottery + refundBet.game_sport;

              if (refundAmount > 0) {
                     let user = await AppUserModel.findOne({
                            where: { id: uid },
                            attributes: ["id", "username", "balance", "nickname"],
                     });

                     if (!user) continue;

                     user.balance += refundAmount;
                     user.save();

                     let contentInbox = ``;
                     contentInbox += `Hệ thống đã hoàn trả cược cho bạn trong khoảng thời gian từ ${OS_TIME().subtract(1, "day").format("DD/MM/YYYY")} tới ${OS_TIME().format("DD/MM/YYYY")}\n`;
                     if (refundBet.game_system > 0) contentInbox += `Hoàn trả Trò Chơi Xok102: ${UTIL.numberWithCommas(refundBet.game_system)}\n`;
                     if (refundBet.game_api > 0) contentInbox += `Hoàn trả Game API: ${UTIL.numberWithCommas(refundBet.game_api)}\n`;
                     if (refundBet.game_sport > 0) contentInbox += `Hoàn trả Thể Thao: ${UTIL.numberWithCommas(refundBet.game_sport)}\n`;
                     if (refundBet.game_lottery > 0) contentInbox += `Hoàn trả Xổ Số: ${UTIL.numberWithCommas(refundBet.game_lottery)}\n`;
                     contentInbox += `Tổng số tiền hoàn trả: ${UTIL.numberWithCommas(refundAmount)}\n`;
                     contentInbox += `Xin cảm ơn quý khách hàng đã sử dụng và ủng hộ hệ thống trong suốt thời gian qua!`;

                     // send inbox
                     let inbox = await AppUserInboxModel.create({
                            type: AppUserInboxModel.TYPE_ENUM.MESSAGE,
                            from_username: "Hệ thống",
                            to_uid: user.id,
                            to_username: user.username,
                            title: `Hoàn trả cược ngày ${OS_TIME().subtract(1, "day").format("DD/MM/YYYY")} - ${OS_TIME().format("DD/MM/YYYY")}`,
                            content: contentInbox,
                     });
              }
       }
}
