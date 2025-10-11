require("module-alias/register");
const sequelize = require("../databases/mysql");

async function initConnection() {
       try {
              await sequelize.authenticate();
              console.log("\x1b[32m%s\x1b[0m", ">>> Task Refund Bet User Connected MySql Database!");
       } catch (error) {
              console.error("\x1b[31m%s\x1b[0m", ">>> Task Refund Bet User Error: ", error);
              process.exit(1);
       }
}

global.UTIL = require("@Utils/helper");
global.OS_TIME = require("@Utils/time");
global.REDIS = require("@Databases/redis");

const { AppSettingModel } = require("@Models/setting/setting.model");

console.log('\x1b[36m%s\x1b[0m', '🚀TASK REFUND BET - REFUND BET USER 🚀');

const { calcRefundBetByValidBet } = require("./valid_bet");
const { calcRefundBetByWinLose } = require("./winlose");

let INTERVAL = null;

(async () => {
       await initConnection();

       INTERVAL = setInterval(async () => {
              const refundBetWinLosePercent = await AppSettingModel.getConfigFromDB("refund_bet_user_status");
              if (refundBetWinLosePercent.value != "on") return;

              const [refundBetUserType, percentGameSystem, percentGameApi, percentGameLottery, percentGameSport] = await Promise.all([
                     AppSettingModel.getConfigFromDB("refund_bet_user_type"),
                     AppSettingModel.getConfigFromDB("refund_bet_user_percent_game_system"),
                     AppSettingModel.getConfigFromDB("refund_bet_user_percent_game_api"),
                     AppSettingModel.getConfigFromDB("refund_bet_user_percent_game_lottery"),
                     AppSettingModel.getConfigFromDB("refund_bet_user_percent_game_sport"),
              ]);

              if (!!refundBetUserType && !!percentGameSystem && !!percentGameApi && !!percentGameLottery && !!percentGameSport) {
                     const percentRefund = {
                            game_system: Number(percentGameSystem.value),
                            game_api: Number(percentGameApi.value),
                            game_lottery: Number(percentGameLottery.value),
                            game_sport: Number(percentGameSport.value),
                     }

                     // khoảng thời gian tính toán
                     const scanTime = OS_TIME().subtract(1, 'hours').toDate();

                     // hoàn trả theo số tiền cược hợp lệ
                     if (refundBetUserType.value == "valid_bet") {
                            await calcRefundBetByValidBet(scanTime, percentRefund);
                     }

                     // hoàn trả theo số tiền thắng/thua
                     if (refundBetUserType.value == "win_lose") {
                            await calcRefundBetByWinLose(scanTime, percentRefund);
                     }

              } else {
                     console.log("Err: Thiếu cấu hình hoàn trả cược!");
                     return;
              }
       }, 30000);
})();