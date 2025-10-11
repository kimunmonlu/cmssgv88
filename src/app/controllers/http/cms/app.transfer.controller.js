const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const AppTransferValidator = require("@Validations/cms/app.transfer.validator");
const AppTransferService = require("@Services/http/cms/app.transfer.service");

module.exports = {
       GetListTransfer: async (req, res) => {
              try {
                     // Validate input
                     const validator = AppTransferValidator.GetListTransfer(req.query);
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
                     if (req.query.uid) match.uid = req.query.uid;
                     if (req.query.username) match.username = req.query.username;
                     if (req.query.receiver_uid) match.receiver_uid = req.query.receiver_uid;
                     if (req.query.receiver_username) match.receiver_username = req.query.receiver_username;
                     if (req.query.amount) match.amount = req.query.amount;
                     if (req.query.note) match.note = { [Op.like]: `%${req.query.note}%` };
                     if (req.query.content)
                            match.content = {
                                   [Op.like]: `%${req.query.content}%`,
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

                     // Service call
                     const data = await AppTransferService.GetListTransfer(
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
