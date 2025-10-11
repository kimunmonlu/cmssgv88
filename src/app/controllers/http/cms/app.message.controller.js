const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const MessageValidator = require("@Validations/cms/app.message.validate");
const MessageService = require("@Services/http/cms/app.message.service");
const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");

module.exports = {
       GetListMessage: async (req, res) => {
              try {
                     const validator = MessageValidator.GetListMessage(req.query);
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
                     match.type = AppUserInboxModel.TYPE_ENUM.MESSAGE;
                     match.is_welcome = false;

                     const format = "DD-MM-YYYY";

                     const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                     const to = req.query.to || OS_TIME().format(format);
                     match.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, format).startOf("day").format(),
                                   OS_TIME(to, format).endOf("day").format(),
                            ],
                     };

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.from_uid) match.from_uid = req.query.from_uid;
                     if (req.query.from_username) match.from_username = req.query.from_username;
                     if (req.query.to_uid) match.to_uid = req.query.to_uid;
                     if (req.query.to_username) match.to_username = req.query.to_username;
                     if (req.query.admin_username) match.admin_username = req.query.admin_username;

                     if (req.query.title) match.title = { [Op.like]: `%${req.query.title}%` };
                     if (req.query.content)
                            match.content = {
                                   [Op.like]: `%${req.query.content}%`,
                            };
                     if (req.query.seen) match.seen = req.query.seen;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt", "type"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await MessageService.GetListMessage(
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
       GetMessageInfo: async (req, res) => {
              try {
                     const validator = MessageValidator.GetMessageInfo(req.params);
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

                     const data = await MessageService.GetMessageInfo(req.params.id);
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
       CreateMessage: async (req, res) => {
              try {
                     const validator = MessageValidator.CreateMessage(req.body);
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

                     const data = await MessageService.CreateMessage(req.user, req.body);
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
       UpdateMessage: async (req, res) => {
              try {
                     req.body.id = req.params.id;
                     const validator = MessageValidator.UpdateMessage(req.body);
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

                     const data = await MessageService.UpdateMessage(req.user, req.body);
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
       DeleteMessage: async (req, res) => {
              try {
                     const validator = MessageValidator.DeleteMessage(req.params);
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

                     const data = await MessageService.DeleteMessage(req.user, req.params);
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
};
