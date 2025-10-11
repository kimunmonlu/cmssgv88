const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const PaymentService = require("@Services/payment/payment.service");
const PaymentValidator = require("@Validations/cms/payment.validate");
const { AppPaymentTransactionModel } = require("@Models/app/payment/payment_transaction.model");

module.exports = {
       GetWithdrawList: async (req, res) => {
              try {
                     const validator = PaymentValidator.GetWithdrawList(req.query);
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

                     match.transaction_type = AppPaymentTransactionModel.TRANSACTION_TYPE_ENUM.WITHDRAW;

                     if (req.query.username) match.username = req.query.username;
                     if (req.query.uid) match.email = req.query.uid;
                     if (req.query.regAmount) match.regAmount = req.query.regAmount;
                     if (req.query.status) match.status = req.query.status;
                     if (req.query.gate_name) match.gate_name = req.query.gate_name;
                     if (req.query.gate_type) match.gate_type = req.query.gate_type;
                     if (req.query.transaction_type) match.transaction_type = req.query.transaction_type;
                     if (req.query.transaction_id) match.transaction_id = req.query.transaction_id;
                     if (req.query.regAmount) match.regAmount = req.query.regAmount;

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
                     const data = await PaymentService.GetWithdrawList(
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
       UpdateWithdrawOrder: async (req, res) => {
              try {
                     const validator = PaymentValidator.UpdateWithdrawOrder(req.body);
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

                     const { transaction_id, status } = req.body;

                     if (!Object.values(AppPaymentTransactionModel.TRANSACTION_STATUS_ENUM).includes(status))
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_SERVER.WRONG,
                                                 TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                          ),
                                   );

                     // Service call
                     const data = await PaymentService.UpdateWithdrawOrder(req.user, transaction_id, status);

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
