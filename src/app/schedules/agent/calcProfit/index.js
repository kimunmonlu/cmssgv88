require("module-alias/register");
const sequelize = require("../../databases/mysql");

async function initConnection() {
       try {
              await sequelize.authenticate();
              console.log("\x1b[32m%s\x1b[0m", ">>> Task Agent Calc Profit Connected MySql Database!");
       } catch (error) {
              console.error("\x1b[31m%s\x1b[0m", ">>> Task Agent Calc Profit Error: ", error);
              process.exit(1);
       }
}


global.REDIS = require("@Databases/redis");
global.UTIL = require("@Utils/helper");
global.OS_TIME = require("@Utils/time");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");
const { AgentConfigModel } = require("@Models/agent/config/config.model");

const calcApiProfit = require("./handles/api");
const calcLotteryProfit = require("./handles/lottery");
const calcSportProfit = require("./handles/sport");
const calcSystemProfit = require("./handles/system");

// lưu trữ danh sách đại lý và người dùng được giới thiệu
let REFERRAL_ARRAY = [];
let INTERVAL = null;

// lấy danh sách đại lý
const getListAgentUsers = async () => {
       const users = await AgentUserModel.findAll({
              attributes: ["id", "name", "username", "referral_code"],
              raw: true
       });
       return users;
}

const getListAppUserByReferralUID = async (referral_uid) => {
       const users = await AppUserModel.findAll({
              where: { referral_uid },
              attributes: ["id", "name", "username", "nickname", "referral_uid"],
              raw: true
       });
       return users;
}

const createReferralArray = async () => {
       // Cache đại lý
       const cacheAction = {
              key: `SYSTEM:REFERRAL_AGENT_TREE`,
              time: 60 * 5, // 5 minutes
       };
       const checkRedisAgentTree = await REDIS.get(cacheAction.key);
       if (checkRedisAgentTree) {
              REFERRAL_ARRAY = checkRedisAgentTree;
              return REFERRAL_ARRAY;
       }

       const agentUsers = await getListAgentUsers();
       REFERRAL_ARRAY = agentUsers;
       await Promise.all(REFERRAL_ARRAY.map(async (agent) => {
              // set config cua dai ly
              agent["config"] = await AgentConfigModel.findOne({
                     where: { uid: agent.id },
                     attributes: ["percent_game_system", "percent_game_api", "percent_game_lottery", "percent_game_sport"],
                     raw: true
              });

              // set users referral cua dai ly
              if (!agent["users"]) agent["users"] = [];
              const appUsers = await getListAppUserByReferralUID(agent.id);
              agent["users"].push(...appUsers);
       }));

       await REDIS.setex(cacheAction.key, cacheAction.time, REFERRAL_ARRAY);
       return REFERRAL_ARRAY;
}

const calcProfit = async (referralArray) => {
       // tính toán hoa hồng game hệ thống
       const scanTime = OS_TIME().subtract(1, 'hours').toDate();

       return await Promise.all([
              calcApiProfit(referralArray, scanTime),
              calcLotteryProfit(referralArray, scanTime),
              calcSportProfit(referralArray, scanTime),
              calcSystemProfit(referralArray, scanTime),
       ]);
}



(async () => {
       await initConnection();
       console.log('\x1b[36m%s\x1b[0m', '🚀 BẮT ĐẦU TÍNH TOÁN DOANH THU ĐẠI LÝ - AGENT PROFIT 🚀');
       // tính toán doanh thu đại lý
       INTERVAL = setInterval(async () => {
              const referralArray = await createReferralArray();
              await calcProfit(referralArray);
       }, 5000);

       // clearInterval(INTERVAL);
})();

// (async () => {
//        const referralArray = await createReferralArray();
//        await calcProfit(referralArray);
//        console.log('\x1b[36m%s\x1b[0m', '🚀 TÍNH TOÁN DOANH THU ĐẠI LÝ - AGENT PROFIT - KẾT THÚC 🚀');
// })();