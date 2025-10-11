const BotGameService = require("@Services/game/bot.service");

module.exports = async () => {
       GAMES.LIST_BOT = [];
       const getListUserBot = await BotGameService.ListUserBot(1000);
       GAMES.LIST_BOT = getListUserBot;
};
