const { AgentUserModel } = require("@Models/agent/user/user.model");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AgentConfigModel } = require("@Models/agent/config/config.model");
const { AgentProfitModel } = require("@Models/agent/profit/profit.model");
const { AgentUserRefundBetModel } = require("@Models/agent/refund_bet/refund_bet.model");

AppUserModel.belongsTo(AgentUserModel, {
       as: "agent_user_info",
       foreignKey: "referral_uid",
       targetKey: "id",
       allowNull: true, // Allow null for direct registration without referral
});

AgentUserModel.hasMany(AppUserModel, {
       as: "user_info",
       foreignKey: "referral_uid",
       sourceKey: "id",
       constraints: false, // Remove foreign key constraint to allow null values
});

AgentUserModel.hasOne(AgentConfigModel, {
       as: "agent_config_info",
       foreignKey: "uid",
       sourceKey: "id",
});

AgentConfigModel.belongsTo(AgentUserModel, {
       as: "agent_user_info",
       foreignKey: "uid",
       targetKey: "id",
});




AgentUserModel.hasMany(AgentProfitModel, {
       as: "agent_user_profit_info",
       foreignKey: "uid",
       sourceKey: "id",
});

AppUserModel.hasMany(AgentProfitModel, {
       as: "app_user_profit_agent_info",
       foreignKey: "user_id",
       sourceKey: "id",
});

// Thiết lập quan hệ giữa AgentUserRefundBetModel và AgentUserModel
AgentUserRefundBetModel.belongsTo(AgentUserModel, {
       as: "agent_user_info",
       foreignKey: "uid",
       targetKey: "id",
});

// Thiết lập quan hệ giữa AgentUserRefundBetModel và AppUserModel
AgentUserRefundBetModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "user_id",
       targetKey: "id",
});


AgentUserModel.hasMany(AgentUserRefundBetModel, {
       as: "agent_user_refund_bet_info",
       foreignKey: "uid",
       sourceKey: "id",
});

AppUserModel.hasMany(AgentUserRefundBetModel, {
       as: "app_user_refund_bet_agent_info",
       foreignKey: "user_id",
       sourceKey: "id",
});

module.exports = {};
