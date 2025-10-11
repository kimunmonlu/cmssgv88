const { GameApiConfigModel } = require("./config/api_config.model");
const { GameApiGameListModel } = require("./config/game_config.model");
const { GameApiProductListModel } = require("./config/product_config.model");
const { GameApiBetOrderModel } = require("./bet_order.model");
const { AppUserModel } = require("@Models/app/user/user.model");

GameApiConfigModel;
GameApiGameListModel;
GameApiProductListModel;
GameApiBetOrderModel;

GameApiBetOrderModel.belongsTo(AppUserModel, {
       as: "user_info",
       foreignKey: "uid",
});

AppUserModel.hasMany(GameApiBetOrderModel, {
       as: "game_api_bet_order",
       foreignKey: "uid",
});
