// const sequelize = require("@Databases/mysql");
// const { Op } = require("sequelize");

const { AppEventFirstDepositModel } = require("@Models/app/event/first_deposit/event_first_deposit.model");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");
const { AppEventMilestoneDepositModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit.model");
// const { AppUserModel } = require("@Models/app/user/user.model");
// const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
// const { AppUserBalanceFluctModel } = require("@Models/app/balance/balance_fluct.model");
// const { AppSettingModel } = require("@Models/setting/setting.model");
// const { AppEventMilestoneDepositModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit.model");
const { AppEventMilestoneDepositProgressModel } = require("@Models/app/event/milestone_deposit/event_milestone_deposit_progress.model");

module.exports = {
       FirstDeposit: {
              List: async function (
                     page = 1,
                     limit = 10,
                     sort = "DESC",
                     match = {},
                     assocScopes = [],
                     distinct = false,
                     attributes = {},
              ) {

                     // console.log(match);

              const [total, data, sum] = await Promise.all([
                            AppEventFirstDepositModel.count({ where: match, distinct }), // Count query
                            AppEventFirstDepositModel.scope(assocScopes).findAll({
                                   // Data query
                                   where: match,
                                   offset: (page - 1) * limit,
                                   limit,
                                   order: [["id", sort]],
                                   attributes: {
                                          ...attributes,
                                          exclude: attributes.exclude ? attributes.exclude : ["deletedAt"],
                                   },
                                   distinct,
                                   include: [
                                          {
                                                 model: AppPaymentTransactionModel,
                                                 as: "transactionInfo",
                                                 attributes: {
                                                        exclude: ["deletedAt", "transaction_data", "transaction_info"],
                                                 },
                                          },
                                   ],
                            }),
                            (async () => {
                                   const sum = await AppEventFirstDepositModel.sum("rewardAmount", { where: {
                                          ...match,
                                          isReceiveReward: true,
                                   } });
                                   return sum || 0;
                            })()
                     ]);


                     return RESP_DATA.SUCCESS({
                            result: data,
                            page,
                            limit,
                            total,
                            sum
                     });
              },
       },
       MilestoneDeposit: {
              List: async function (
                     page = 1,
                     limit = 10,
                     sort = "DESC",
                     match = {},
                     assocScopes = [],
                     distinct = false,
                     attributes = {},
              ) {

                     // console.log(match);

                     const [total, data, sum] = await Promise.all([
                            AppEventMilestoneDepositModel.count({ where: match, distinct }), // Count query
                            AppEventMilestoneDepositModel.scope(assocScopes).findAll({
                                   // Data query
                                   where: match,
                                   offset: (page - 1) * limit,
                                   limit,
                                   order: [["id", sort]],
                                   attributes: {
                                          ...attributes,
                                          exclude: attributes.exclude ? attributes.exclude : ["deletedAt"],
                                   },
                                   distinct,
                                   include: [
                                          {
                                                 model: AppEventMilestoneDepositProgressModel,
                                                 as: "milestoneDepositProgress",
                                                 attributes: {
                                                        exclude: ["deletedAt", "id", "uid", "username"],
                                                 },
                                          },
                                   ],
                            }),
                            (async () => {
                                   const sum = await AppEventMilestoneDepositProgressModel.sum("rewardAmount", { where: {
                                          ...match,
                                          isReceived: true,
                                   } });
                                   return sum || 0;
                            })()
                     ]);

                     return RESP_DATA.SUCCESS({
                            result: data,
                            page,
                            limit,
                            total,
                            sum
                     });
              },
       }
};
