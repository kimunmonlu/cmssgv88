const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const DealerValidator = require("@Validations/cms/dealer.validate");
const DealerService = require("@Services/http/cms/dealer.service");

module.exports = {
       ListDealer: async (req, res) => {
              try {
                     const validator = DealerValidator.GetListDealerUser(req.query);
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
                            const from = req.query.from || moment().subtract(10, "y").format(format);
                            const to = req.query.to || moment().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          moment(from, format).startOf("day").format(),
                                          moment(to, format).endOf("day").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.name)
                            match.name = {
                                   [Op.like]: "%" + req.query.name + "%",
                            };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     const data = await DealerService.ListDealer(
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
                     const validator = DealerValidator.GetListBalanceFluct(req.query);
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
                     const data = await DealerService.GetListBalanceFluct(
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
       Action: {},
};
