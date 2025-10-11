require("module-alias/register");
const sequelize = require("../../databases/mysql");

async function initConnection() {
       try {
              await sequelize.authenticate();
              console.log("\x1b[32m%s\x1b[0m", ">>> Task Refund Bet Agent Connected MySql Database!");
       } catch (error) {
              console.error("\x1b[31m%s\x1b[0m", ">>> Task Refund Bet Agent Error: ", error);
              process.exit(1);
       }
}

global.UTIL = require("@Utils/helper");
global.OS_TIME = require("@Utils/time");
global.REDIS = require("@Databases/redis");

const { AppSettingModel } = require("@Models/setting/setting.model");

console.log('\x1b[36m%s\x1b[0m', '🚀TASK REFUND BET - REFUND BET AGENT 🚀');

const { calcRefundBetByValidBet } = require("./valid_bet");
const { calcRefundBetByWinLose } = require("./winlose");

// lưu trữ danh sách đại lý và người dùng được giới thiệu
let REFERRAL_ARRAY = [];
let INTERVAL = null;

const getReferralArray = async () => {
       // lấy danh sách đại lý từ redis (đã lưu trước đó bên tính toán doanh thu đại lý - luôn luôn có dữ liệu - có thể miss trong khoảng thời gian 5 phút)
       const cacheAction = { key: `SYSTEM:REFERRAL_AGENT_TREE` };
       const checkRedisAgentTree = await REDIS.get(cacheAction.key);
       if (checkRedisAgentTree) {
              REFERRAL_ARRAY = checkRedisAgentTree;
              return REFERRAL_ARRAY;
       }
}

(async () => {
       await initConnection();

       INTERVAL = setInterval(async () => {
              // lấy danh sách đại lý và người dùng được giới thiệu
              await getReferralArray();

              if (REFERRAL_ARRAY.length == 0) return console.log("REFUND AGENT BET: Err: Không có danh sách đại lý!");

              const refundBetWinLosePercent = await AppSettingModel.getConfigFromDB("refund_bet_agent_status");
              if (refundBetWinLosePercent.value != "on") return;

              const [refundBetUserType, percentGameSystem, percentGameApi, percentGameLottery, percentGameSport] = await Promise.all([
                     AppSettingModel.getConfigFromDB("refund_bet_agent_type"),
                     AppSettingModel.getConfigFromDB("refund_bet_agent_percent_game_system"),
                     AppSettingModel.getConfigFromDB("refund_bet_agent_percent_game_api"),
                     AppSettingModel.getConfigFromDB("refund_bet_agent_percent_game_lottery"),
                     AppSettingModel.getConfigFromDB("refund_bet_agent_percent_game_sport"),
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
                            await calcRefundBetByValidBet(scanTime, percentRefund, REFERRAL_ARRAY);
                     }

                     // hoàn trả theo số tiền thắng/thua
                     if (refundBetUserType.value == "win_lose") {
                            await calcRefundBetByWinLose(scanTime, percentRefund, REFERRAL_ARRAY);
                     }

              } else {
                     console.log("REFUND AGENT BET: Err: Thiếu cấu hình hoàn trả cược!");
                     return;
              }
       }, 30000);
})();