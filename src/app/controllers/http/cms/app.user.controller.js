const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const AppUserValidator = require("@Validations/cms/app.user.validate");
const AppUserService = require("@Services/http/cms/app.user.service");
const { AppUserModel } = require("@Models/app/user/user.model");
const { AgentUserModel } = require("@Models/agent/user/user.model");
// const { AppUserEnties } = require("@Models/cms/user/user.model");

module.exports = {
       GetListAppUsers: async (req, res) => {
              try {
                     // Validate input
                     const validator = AppUserValidator.GetListAppUser(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const time_range = {};
                     let game_type = "all";
                     const format = "DD-MM-YYYY";
                     match.is_bot = false;
                     match.account_type = AppUserModel.ACCOUNT_TYPE_ENUM.CUSTOMER;

                     const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                     const to = req.query.to || OS_TIME().format(format);
                     time_range.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, format).startOf("day").format(),
                                   OS_TIME(to, format).endOf("day").format(),
                            ],
                     };

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.account_type) match.account_type = req.query.account_type;
                     if (req.query.status) match.status = req.query.status;
                     if (req.query.name) match.name = { [Op.like]: `%${req.query.name}%` };
                     if (req.query.username)
                            match.username = {
                                   [Op.like]: `%${req.query.username}%`,
                            };
                     if (req.query.phone) match.phone = { [Op.like]: `%${req.query.phone}%` };
                     if (req.query.email) match.email = { [Op.like]: `%${req.query.email}%` };
                     if (req.query.referral_uid) match.referral_uid = req.query.referral_uid;
                     if (req.query.telegram_id) match.telegram_id = req.query.telegram_id;
                     if (req.query.nickname)
                            match.nickname = {
                                   [Op.like]: `%${req.query.nickname}%`,
                            };


                     if (req.query.game_type) game_type = req.query.game_type;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt", "security_token", "is_bot"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : ["withRole", "withAgentInfo"];
                     const distinct = false;

                     if (req.query.referral_code) {
                            const agent = await AgentUserModel.findOne({
                                   where: {
                                          referral_code: req.query.referral_code,
                                   },
                            });
                            if (agent) match.referral_uid = agent.id;
                     }

                     // Service call
                     const data = await AppUserService.GetListUsers(
                            page,
                            limit,
                            sort,
                            match,
                            time_range,
                            game_type,
                            assocScopes,
                            distinct,
                            attributes,
                     );

                     return res.status(200).json(data);
              } catch (e) {
                     console.error(e);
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
       GetListAppDealers: async (req, res) => {
              try {
                     // Validate input
                     const validator = AppUserValidator.GetListAppUser(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const format = "DD-MM-YYYY";
                     match.is_bot = false;
                     match.account_type = AppUserModel.ACCOUNT_TYPE_ENUM.DEALER;

                     if (req.query.from || req.query.to) {
                            const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to || OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("day").format(),
                                          OS_TIME(to, format).endOf("day").format(),
                                   ],
                            };
                     }

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.account_type) match.account_type = req.query.account_type;
                     if (req.query.status) match.status = req.query.status;
                     if (req.query.name) match.name = { [Op.like]: `%${req.query.name}%` };
                     if (req.query.username)
                            match.username = {
                                   [Op.like]: `%${req.query.username}%`,
                            };
                     if (req.query.phone) match.phone = { [Op.like]: `%${req.query.phone}%` };
                     if (req.query.email) match.email = { [Op.like]: `%${req.query.email}%` };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : ["withRole"];
                     const distinct = false;

                     // Service call
                     const data = await AppUserService.GetListDealers(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
                     );

                     return res.status(200).json(data);
              } catch (e) {
                     console.error(e);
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
       GetUserInfo: async (req, res) => {
              const validator = AppUserValidator.GetUserInfo(req.params);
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

              try {
                     const { id } = req.params;
                     const info = await AppUserService.GetUserInfo(id);
                     return res.status(200).json(info);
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
       GetUserTipHistory: async (req, res) => {
              try {
                     const validator = AppUserValidator.GetUserTipHistory(req.query);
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

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const format = "DD-MM-YYYY";

                     if (req.query.from || req.query.to) {
                            const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to || OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("day").format(),
                                          OS_TIME(to, format).endOf("day").format(),
                                   ],
                            };
                     }

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.game_name) match.game_name = req.query.game_name;
                     if (req.query.game_type) match.game_type = req.query.game_type;
                     if (req.query.room_code) match.room_code = req.query.room_code;
                     if (req.query.session) match.session = req.query.session;
                     if (req.query.uid) match.uid = req.query.uid;
                     if (req.query.dealer_uid) match.dealer_uid = req.query.dealer_uid;
                     if (req.query.username) match.username = match.username;
                     if (req.query.dealer_username) match.dealer_username = req.query.dealer_username;
                     if (req.query.note) match.note = { [Op.like]: `%${req.query.note}%` };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await AppUserService.GetUserTipHistory(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
                     );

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
       GetListBalanceFluct: async (req, res) => {
              try {
                     const validator = AppUserValidator.GetListBalanceFluct(req.query);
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

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const format = "DD-MM-YYYY";

                     if (req.query.from || req.query.to) {
                            const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to || OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("day").format(),
                                          OS_TIME(to, format).endOf("day").format(),
                                   ],
                            };
                     }

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.admin_username) match.admin_username = req.query.admin_username;
                     if (req.query.uid) match.uid = req.query.uid;
                     if (req.query.username) match.username = req.query.username;
                     if (req.query.game_name) match.action_type = req.query.game_name;
                     if (req.query.game_type) match.game_type = req.query.game_type;
                     if (req.query.room_code) match.room_code = req.query.room_code;
                     if (req.query.session) match.session = req.query.session;
                     if (req.query.action_type) match.action_type = req.query.action_type;
                     if (req.query.type) match.type = req.query.type;
                     if (req.query.amount) match.amount = req.query.amount;
                     if (req.query.note) match.note = { [Op.like]: `%${req.query.note}%` };
                     if (req.query.status) match.status = req.query.status;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await AppUserService.GetListBalanceFluct(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
                     );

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
       Action: {
              UpdateUserAvatar: async (req, res) => {
                     try {
                            var validator;
                            validator = AppUserValidator.GetUserInfo(req.params);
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
                            validator = AppUserValidator.UpdateUserAvatar(req.files);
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

                            var avatar = req.files.image;
                            const update = await AppUserService.UpdateUserAvatar(req.params.id, avatar);
                            return res.status(200).json(update);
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
              UpdateUserInfo: async (req, res) => {
                     let validator;
                     validator = AppUserValidator.GetUserInfo(req.params);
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
                     // console.log(req.body);
                     req.body.id = req.params.id;
                     validator = AppUserValidator.UpdateUserInfo(req.body);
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

                     try {
                            const adminInfo = {
                                   userId: req.user?.id,
                            };

                            const update = await AppUserService.UpdateUserInfo(req.body, adminInfo);
                            return res.status(200).json(update);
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
              UpdateUserBalance: async (req, res) => {
                     let validator;
                     validator = AppUserValidator.GetUserInfo(req.params);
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
                     req.body.id = req.params.id;
                     validator = AppUserValidator.UpdateUserBalance(req.body);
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

                     try {
                            const update = await AppUserService.UpdateUserBalance(req.user, req.body);
                            return res.status(200).json(update);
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
              UpdateUserPassword: async (req, res) => {
                     let validator;
                     validator = AppUserValidator.GetUserInfo(req.params);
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
                     req.body.id = req.params.id;
                     validator = AppUserValidator.UpdateUserPassword(req.body);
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

                     try {
                            const update = await AppUserService.UpdateUserPassword(req.body);
                            return res.status(200).json(update);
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
              DeleteUser: async (req, res) => {
                     try {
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
              KickAuthen: async (req, res) => {
                     try {
                            var validator;
                            validator = AppUserValidator.GetUserInfo(req.params);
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
                            const update = await AppUserService.KickAuthen(req.params.id);
                            return res.status(200).json(update);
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
       },
};
