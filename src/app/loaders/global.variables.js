module.exports = (ws, app) => {
       global._ROOT_PATH = process.cwd();
       global._SRC_PATH = `${_ROOT_PATH}/src`;
       global.UTIL = require("@Utils/helper");
       global.DATABASE = require("@Databases/mysql");
       global.REDIS = require("@Databases/redis");
       global.DATABASE_UTIL = require("@Models/utils");
       global.MAIN_SOCKET = ws;
       global.LOGGER = require("@Utils/logger").loggerConsole;
       global.OS_TIME = require("@Utils/time");
       global.TEXT_ENUM = require("@Utils/contanst/text");
       global.CODE_ENUM = require("@Utils/contanst/code");
       global.SCENE_ENUM = require("@Utils/contanst/scene");
       global.RESP_DATA = require("@Utils/response");
       global.SOCKET_EVENT = require("@Utils/contanst/socket-event");
       global.SOCKET_RESP_DATA = require("@Utils/socket-response");
       global.TELEGRAM_BOT = require("@Utils/telegram-bot");
       // game storage
       global.GAMES = {};
       global.PAYMENT_TASK = {};
};
