const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const HistoryValidator = require("@Validations/cms/games/xocdia/history.validate");
const HistoryService = require("@Services/http/cms/games/xocdia/history.service");

module.exports = {
       HistoryBet: async (req, res) => {
              try {
                     // Validate input
                     const validator = HistoryValidator.GetHistoryBet(req.query);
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
                     if (req.query.room_code) match.room_code = req.query.room_code;
                     if (req.query.session) match.session = req.query.session;
                     if (req.query.is_win) match.is_win = req.query.is_win;
                     if (req.query.username) match.username = req.query.username;
                     if (req.query.bet_door) match.bet_door = req.query.bet_door;
                     //  if (req.query.username) match.username = { [Op.like]: `%${req.query.username}%` };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await HistoryService.GetHistoryBet(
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
       HistoryBetDetailByBetDoor: async (req, res) => {
              try {
                     const validator = HistoryValidator.GetHistoryBetDetailByBetDoor(req.query);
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

                     const data = await HistoryService.GetHistoryBetDetailByBetDoor(req.query);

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
       GetListBalanceFluctRoom: async (req, res) => {
              try {
                     const validator = HistoryValidator.GetListBalanceFluctRoom(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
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
                     if (req.query.room_code) match.room_code = req.query.room_code;
                     if (req.query.session) match.session = req.query.session;
                     if (req.query.action_type) match.action_type = req.query.action_type;
                     if (req.query.type) match.type = req.query.type;
                     if (req.query.amount) match.amount = req.query.amount;
                     if (req.query.note) match.note = { [Op.like]: `%${req.query.note}%` };
                     if (req.query.status) match.status = req.query.status;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await HistoryService.GetListBalanceFluctRoom(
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
       GetListContractorBet: async (req, res) => {
              try {
                     const room_code = req.params.room_code;
                     const contractor_username = req.params.contractor_username;

                     if (!room_code || !contractor_username) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Room code and contractor username are required",
                                          ),
                                   );
                     }
                     const validator = HistoryValidator.GetListContractorBet(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};

                     match.room_code = room_code;
                     match.contractor_username = contractor_username;

                     // const format = "DD-MM-YYYY";

                     if (req.query.from) {
                            match.createdAt = {
                                   [Op.between]: [OS_TIME(req.query.from), OS_TIME(req.query.to || OS_TIME())],
                            };
                     } else {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "From is required!",
                                          ),
                                   );
                     }

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await HistoryService.GetListContractorBet(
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
       GetHistorySesion: async (req, res) => {
              try {
                     const validator = HistoryValidator.GetHistorySesion(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     match.is_new = false;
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
                     if (req.query.room_code) match.room_code = req.query.room_code;
                     if (req.query.session) match.session = req.query.session;
                     if (req.query.result) match.result = req.query.result;
                     if (req.query.result_text) match.result_text = req.query.result_text;
                     if (req.query.result_face) match.result_face = req.query.result_face;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await HistoryService.GetHistorySesion(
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
};
