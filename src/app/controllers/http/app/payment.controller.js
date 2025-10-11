const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const PaymentService = require("@Services/payment/payment.service");
const PaymentValidator = require("@Validations/app/payment.validate");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");

module.exports = {
       GetBankSupportList: async (req, res) => {
              try {
                     const data = await PaymentService.GetBankSupportList();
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
       GetFinanceList: async (req, res) => {
              try {
                     const validator = PaymentValidator.GetFinanceList(req.query);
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

                     match.uid = req.user.id;
                     match.status = {
                            [Op.ne]: [AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM.PROCESSING],
                     };
                     if (req.query.gate_name) match.gate_name = req.query.gate_name;
                     if (req.query.gate_type) match.gate_type = req.query.gate_type;
                     if (req.query.transaction_type) match.transaction_type = req.query.transaction_type;
                     if (req.query.transaction_id) match.transaction_id = req.query.transaction_id;
                     if (req.query.regAmount) match.regAmount = req.query.regAmount;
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
                     const data = await PaymentService.GetFinanceList(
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
};
