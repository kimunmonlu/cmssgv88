require("module-alias/register");
const workerpool = require('workerpool');
const { Op } = require("sequelize");
const sequelize = require("../databases/mysql");
// global.REDIS = require("@Databases/redis");
// global.UTIL = require("@Utils/helper");
// global.OS_TIME = require("@Utils/time");
const { AgentProfitModel } = require("@Models/agent/profit/profit.model");

async function initConnection() {
       try {
              await sequelize.authenticate();
              // console.log("MySQL connected (worker).");
       } catch (error) {
              console.error("MySQL connection error:", error);
              process.exit(1);
       }
}


const calculateProfitAgent = async (userIds, from, to, game_type) => {
       await initConnection();

       const results = await Promise.all(userIds.map(async (userId) => {
              let COMMISSION_GAME_SYSTEM = 0;
              let COMMISSION_GAME_API = 0;
              let COMMISSION_GAME_LOTTERY = 0;
              let COMMISSION_GAME_SPORT = 0;

              const AGENT_PROFIT_LIST = await AgentProfitModel.findAll({
                     where: {
                            uid: userId,
                            createdAt: { [Op.gte]: from, [Op.lte]: to }
                     },
                     attributes: ["id", "uid", "user_id", "game_name", "game_type", "profit_by", "amount"],
              });

              await Promise.all(AGENT_PROFIT_LIST.map(async (agentProfit) => {
                     if (game_type == "all" || game_type == "game_system") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.SYSTEM) {
                                   COMMISSION_GAME_SYSTEM += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_api") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.API) {
                                   COMMISSION_GAME_API += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_lottery") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.LOTTERY) {
                                   COMMISSION_GAME_LOTTERY += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_sport") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.SPORT) {
                                   COMMISSION_GAME_SPORT += agentProfit.amount;
                            }
                     }
              }));

              return {
                     uid: userId,
                     game_system: COMMISSION_GAME_SYSTEM || 0,
                     game_api: COMMISSION_GAME_API || 0,
                     game_lottery: COMMISSION_GAME_LOTTERY || 0,
                     game_sport: COMMISSION_GAME_SPORT || 0,
              };
       }));

       return results;
}

const calculateProfitAgentByUser = async (userIds, from, to, game_type) => {
       await initConnection();

       const results = await Promise.all(userIds.map(async (userId) => {
              let COMMISSION_GAME_SYSTEM = 0;
              let COMMISSION_GAME_API = 0;
              let COMMISSION_GAME_LOTTERY = 0;
              let COMMISSION_GAME_SPORT = 0;

              const AGENT_PROFIT_LIST = await AgentProfitModel.findAll({
                     where: {
                            user_id: userId,
                            createdAt: { [Op.gte]: from, [Op.lte]: to }
                     },
                     attributes: ["id", "uid", "user_id", "game_name", "game_type", "profit_by", "amount"],
              });

              await Promise.all(AGENT_PROFIT_LIST.map(async (agentProfit) => {
                     if (game_type == "all" || game_type == "game_system") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.SYSTEM) {
                                   COMMISSION_GAME_SYSTEM += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_api") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.API) {
                                   COMMISSION_GAME_API += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_lottery") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.LOTTERY) {
                                   COMMISSION_GAME_LOTTERY += agentProfit.amount;
                            }
                     }

                     if (game_type == "all" || game_type == "game_sport") {
                            if (agentProfit.game_type == AgentProfitModel.GAME_TYPE_ENUM.SPORT) {
                                   COMMISSION_GAME_SPORT += agentProfit.amount;
                            }
                     }
              }));

              return {
                     uid: userId,
                     game_system: COMMISSION_GAME_SYSTEM || 0,
                     game_api: COMMISSION_GAME_API || 0,
                     game_lottery: COMMISSION_GAME_LOTTERY || 0,
                     game_sport: COMMISSION_GAME_SPORT || 0,
              };
       }));

       return results;
}

workerpool.worker({
       calculateProfitAgent,
       calculateProfitAgentByUser
});