const { AppUserModel } = require("./user/user.model");
const { AppRoleListModel } = require("./role/role_list.model");
const { AppRolePermissionModel } = require("./role/role_permission.model");
const { AppUserInboxModel } = require("./inbox/inbox.model");
const { AppUserTelegramModel } = require("./telegram/telegram.model");
const { AppPaymentConfigModel } = require("./payment/payment_config.model");
const { AppPaymentTransactionModel } = require("./payment/payment_transaction.model");
const { AppPaymentManualBankListModel } = require("./payment/payment_manual_bank_list.model");
const { AppPaymentBankSupportListModel } = require("./payment/payment_bank_support_list.model");
const { AppUserTipModel } = require("./tip/tip.model");
const { AppUserTransferModel } = require("./transfer/transfer.model");
const { AppUserBalanceFluctModel } = require("./balance/balance_fluct.model");
const { AppAnnouncementModel } = require("./announcement/announcement.model");
const { AppUserRefundBetModel } = require("./refund_bet/refund_bet.model");
const { AppEventFirstDepositModel } = require("./event/first_deposit/event_first_deposit.model");
const { AppEventMilestoneDepositModel } = require("./event/milestone_deposit/event_milestone_deposit.model");
const { AppEventMilestoneDepositProgressModel } = require("./event/milestone_deposit/event_milestone_deposit_progress.model");
const { AppUserUpdateLogModel } = require("./user_update_log/user_update_log.model");


AppUserInboxModel;
AppUserTelegramModel;
AppPaymentConfigModel;
AppPaymentTransactionModel;
AppPaymentManualBankListModel;
AppPaymentBankSupportListModel;
AppUserTipModel;
AppUserTransferModel;
AppUserBalanceFluctModel;
AppAnnouncementModel;
AppUserRefundBetModel;
AppEventFirstDepositModel;
AppUserUpdateLogModel;

AppUserModel.belongsTo(AppRoleListModel, {
       as: "user_role",
       foreignKey: "role",
});

AppRoleListModel.belongsTo(AppRolePermissionModel, {
       as: "role_permission",
       foreignKey: "id",
});

AppRolePermissionModel.hasMany(AppRoleListModel, {
       as: "role_info",
       foreignKey: "role_permisstions_id",
});

AppPaymentTransactionModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppPaymentTransactionModel, {
       as: "bankHistory",
       foreignKey: "id",
});

AppAnnouncementModel.belongsTo(AppUserModel, {
       as: "adminInfo",
       foreignKey: "admin_uid",
});

AppUserModel.hasMany(AppAnnouncementModel, {
       as: "announcementList",
       foreignKey: "admin_uid",
});

AppUserRefundBetModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppUserRefundBetModel, {
       as: "refundBetList",
       foreignKey: "uid",
});


AppEventFirstDepositModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppEventFirstDepositModel, {
       as: "eventFirstDeposit",
       foreignKey: "uid",
});

// transaction_id trong AppEventFirstDepositModel liên kết với transaction_id trong AppPaymentTransactionModel
AppEventFirstDepositModel.belongsTo(AppPaymentTransactionModel, {
       as: "transactionInfo",
       targetKey: "transaction_id", // transaction_id bên AppPaymentTransactionModel là khóa liên kết
       foreignKey: "transaction_id", // transaction_id bên AppEventFirstDepositModel
});

AppPaymentTransactionModel.hasOne(AppEventFirstDepositModel, {
       as: "eventFirstDeposit",
       sourceKey: "transaction_id", // transaction_id bên AppPaymentTransactionModel là khóa liên kết
       foreignKey: "transaction_id", // transaction_id bên AppEventFirstDepositModel
});


AppEventMilestoneDepositModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppEventMilestoneDepositModel, {
       as: "eventMilestoneDeposit",
       foreignKey: "uid",
});


AppEventMilestoneDepositProgressModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppEventMilestoneDepositProgressModel, {
       as: "eventMilestoneDepositProgress",
       foreignKey: "uid",
});


AppEventMilestoneDepositProgressModel.belongsTo(AppEventMilestoneDepositModel, {
       as: "milestoneDeposit", // Đổi tên tránh trùng với tên thuộc tính
       foreignKey: "milestoneDepositId",
});

AppEventMilestoneDepositModel.hasMany(AppEventMilestoneDepositProgressModel, {
       as: "milestoneDepositProgress", // Đổi tên tránh trùng với tên thuộc tính
       foreignKey: "milestoneDepositId",
});


AppUserUpdateLogModel.belongsTo(AppUserModel, {
       as: "userInfo",
       foreignKey: "uid",
});

AppUserModel.hasMany(AppUserUpdateLogModel, {
       as: "updateLogs",
       foreignKey: "uid",
});
