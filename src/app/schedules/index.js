require("module-alias/register");
const sequelize = require("./databases/mysql");

global.UTIL = require("@Utils/helper");
global.OS_TIME = require("@Utils/time");
global.REDIS = require("@Databases/redis");

async function initConnection() {
       try {
              await sequelize.authenticate();
              console.log("\x1b[32m%s\x1b[0m", ">>> Task Schedules Connected MySql Database!");
       } catch (error) {
              console.error("\x1b[31m%s\x1b[0m", ">>> Task Schedules Error: ", error);
              process.exit(1);
       }
}

initConnection();

const refundUserBet = require("./refund_bet/refund");
const refundAgentBet = require("./agent/refund_bet/refund");

let isRunningRefundUser = false;
let isRunningRefundAgent = false;

setInterval(async () => {
       if (isRunningRefundUser) return console.warn("CRON TASKS đang chạy, bỏ qua lần này.");

       isRunningRefundUser = true;

       try {
              await refundUserBet();
       } catch (err) {
              console.error("[REFUND USER ERROR]", err);
       } finally {
              isRunningRefundUser = false;
       }
}, 60 * 1000);

setInterval(async () => {
       if (isRunningRefundAgent) return console.warn("CRON TASKS đang chạy, bỏ qua lần này.");

       isRunningRefundAgent = true;

       try {
              await refundAgentBet();
       } catch (err) {
              console.error("[REFUND AGENT ERROR]", err);
       } finally {
              isRunningRefundAgent = false;
       }
}, 60 * 1000);