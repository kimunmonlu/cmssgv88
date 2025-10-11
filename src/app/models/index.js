const env = require("@Configs/env");
const sequelize = require("@Databases/mysql");

// Initialize App Model Association
require("@Models/app/association");

// Initialize Cms Model Association
require("@Models/cms/association");

// Initialize Dealer Model Association
require("@Models/dealer/association");

// Initialize Game Model Association
require("@Models/game/association");

// Initialize Game API Model Association
require("@Models/game_api/association");

// Initialize Agent Model Association
require("@Models/agent/association");

const sequelizeConn = env.ENV_ENVIROMENT === "development"
       ? sequelize.sync({
              alter: true,
              logging: env.MYSQL_LOG_SYNC === "true" ? console.log : false
       })
       : sequelize.authenticate();

module.exports = sequelizeConn;