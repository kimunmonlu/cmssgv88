module.exports = (ws, app) => {
       require("./sentry.init.js")(app);
       require("./db.connection");
       require("@Utils/errorHandle");
       require("@Utils/telegram-bot/setWebhook")(ws, app);
       require("./global.variables")(ws, app);
       require("./webSocket")(ws);
       require("./game.init.bot")(ws, app);
       require("./game.online.set.js")(ws, app);
       require("./game.init")(ws, app);

       //== payment ==//
       require("./payment");
};
