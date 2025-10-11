const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const RefundBetValidator = require("@Validations/cms/refund_bet.validate");
const RefundBetService = require("@Services/http/cms/refund.bet.service");

module.exports = {
       ListRefundBetUser: async (req, res) => {
              try {
                     const validator = RefundBetValidator.ListRefundBetUser(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );

                     let match = {};
                     let assocScopes = [
                            "withUserInfo"
                     ];
                     let distinct = false;

                     // filter query key and add to filter object
                     // for (var key in req.query) (Object.prototype.hasOwnProperty.call(AppUserEnties, key)) ? match[key] = req.query[key] : null;

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     const formatFromTo = "DD-MM-YYYY";
                     const formatDateStartEnd = "YYYY-MM-DD";
                     let from = req.query.from;
                     let to = req.query.to;
                     if (!from && !to && req.query.dateStart && req.query.dateEnd) {
                            from = OS_TIME(req.query.dateStart, formatDateStartEnd).format(formatFromTo);
                            to = OS_TIME(req.query.dateEnd, formatDateStartEnd).format(formatFromTo);
                     }
                     from = from ? from : OS_TIME().subtract(10, "y").format(formatFromTo);
                     to = to ? to : OS_TIME().format(formatFromTo);

                     match.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, formatFromTo).startOf("days").format(),
                                   OS_TIME(to, formatFromTo).endOf("days").format(),
                            ],
                     };

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.username) {
                            assocScopes.push({ method: ["byUsername", req.query.username] });
                     }
                     // if (!!req.query.uid) {
                     //        assocScopes.push({ method: ["byUid", req.query.uid] });
                     // }
                     if (!!req.query.uid) match.uid = req.query.uid;
                     if (!!req.query.game_type) match.game_type = req.query.game_type;
                     if (!!req.query.game_name) match.game_name = req.query.game_name;
                     if (!!req.query.refund_type) match.refund_type = req.query.refund_type;
                     if (!!req.query.refund_by) match.refund_by = req.query.refund_by;
                     if (!!req.query.bet_order_id) match.bet_order_id = req.query.bet_order_id;
                     if (!!req.query.status) match.status = req.query.status;



                     const data = await RefundBetService.ListRefundBetUser(page, limit, sort, match, assocScopes, distinct, {
                            exclude: ["deletedAt", "payload"],
                            // include: []
                     });
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       ListRefundBetAgent: async (req, res) => {
              try {
                     const validator = RefundBetValidator.ListRefundBetAgent(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );

                     let match = {};
                     let assocScopes = [
                            "withAgentInfo",
                            "withUserInfo"
                     ];
                     let distinct = false;

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     const formatFromTo = "DD-MM-YYYY";
                     const formatDateStartEnd = "YYYY-MM-DD";
                     let from = req.query.from;
                     let to = req.query.to;
                     if (!from && !to && req.query.dateStart && req.query.dateEnd) {
                            from = OS_TIME(req.query.dateStart, formatDateStartEnd).format(formatFromTo);
                            to = OS_TIME(req.query.dateEnd, formatDateStartEnd).format(formatFromTo);
                     }
                     from = from ? from : OS_TIME().subtract(10, "y").format(formatFromTo);
                     to = to ? to : OS_TIME().format(formatFromTo);

                     match.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, formatFromTo).startOf("days").format(),
                                   OS_TIME(to, formatFromTo).endOf("days").format(),
                            ],
                     };

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.user_username) {
                            assocScopes.push({ method: ["byUserUsername", req.query.user_username] });
                     }
                     if (!!req.query.user_id) match.user_id = req.query.user_id;
                     if (!!req.query.agent_username) {
                            assocScopes.push({ method: ["byAgentUsername", req.query.agent_username] });
                     }
                     if (!!req.query.uid) match.uid = req.query.uid;
                     if (!!req.query.referral_code) {
                            assocScopes.push({ method: ["byAgentReferralCode", req.query.referral_code] });
                     }

                     if (!!req.query.game_type) match.game_type = req.query.game_type;
                     if (!!req.query.game_name) match.game_name = req.query.game_name;
                     if (!!req.query.refund_type) match.refund_type = req.query.refund_type;
                     if (!!req.query.refund_by) match.refund_by = req.query.refund_by;
                     if (!!req.query.bet_order_id) match.bet_order_id = req.query.bet_order_id;
                     if (!!req.query.status) match.status = req.query.status;

                     const data = await RefundBetService.ListRefundBetAgent(page, limit, sort, match, assocScopes, distinct, {
                            exclude: ["deletedAt", "payload"],
                            // include: []
                     });
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       GetConfigRefundBetUser: async (req, res) => {
              try {
                     const data = await RefundBetService.GetConfigRefundBetUser();
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       UpdateConfigRefundBetUser: async (req, res) => {
              try {
                     const data = await RefundBetService.UpdateConfigRefundBetUser(req.body);
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       GetConfigRefundBetAgent: async (req, res) => {
              try {
                     const data = await RefundBetService.GetConfigRefundBetAgent();
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
       UpdateConfigRefundBetAgent: async (req, res) => {
              try {
                     const data = await RefundBetService.UpdateConfigRefundBetAgent(req.body);
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       }
};
