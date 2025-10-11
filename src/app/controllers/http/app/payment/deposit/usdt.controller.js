const PaymentService = require("@Services/payment/payment.service");
const PaymentValidator = require("@Validations/app/payment.validate");
const NERWORK_ALLOW_ENUM = ["btc", "eth", "bsc"];

module.exports = {
       Auto: {
              CreateTransaction: async (req, res) => {
                     const validator = PaymentValidator.DEPOSIT.Usdt.Auto.CreateTransaction(req.body);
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
                     if (!NERWORK_ALLOW_ENUM.includes(req.body.network))
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Mạng USDT không hợp lệ!",
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );
                     try {
                            const submit = await PaymentService.DEPOSIT.Usdt.Auto.CreateTransaction(req);
                            return res.status(200).json(submit);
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
