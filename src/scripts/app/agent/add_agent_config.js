require("module-alias/register");
require("@Loaders/db.connection");

const { AgentConfigModel } = require("@Models/agent/config/config.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");

async function addAgentConfig() {
       const agentUsers = await AgentUserModel.findAll();

       for (const agentUser of agentUsers) {
              const checkConfig = await AgentConfigModel.findOne({
                     where: {
                            uid: agentUser.id,
                     },
              });
              if (!checkConfig) {
                     console.log(`Add AgentConfig: ${agentUser.id} - ${agentUser.username}`);
                     await AgentConfigModel.create({
                            uid: agentUser.id,
                            percent_game_system: 0,
                            percent_game_api: 0,
                            percent_game_lottery: 0,
                            percent_game_sport: 0,
                     });
              } else {
                     console.log(`AgentConfig already exists: ${agentUser.id} - ${agentUser.username}`);
              }
       }
       console.log("SUCCESS!");
}

addAgentConfig();
