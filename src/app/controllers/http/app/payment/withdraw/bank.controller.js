const PaymentService = require("@Services/payment/payment.service");
const PaymentValidator = require("@Validations/app/payment.validate");

module.exports = {
       // Auto: {
       //     CreateTransaction: async (req, res) => {
       //         const validator = PaymentValidator.DEPOSIT.Bank.Auto.CreateTransaction(req.body);
       //         if (!validator.stopOnFirstFailure().validate()) return res.status(200).json(RESP_DATA.ERROR(
       //             CODE_ENUM.ERROR_FORM.INVALID_FIELD,
       //             TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
       //             validator.errors().first()
       //         ));
       //         try {
       //             const submit = await PaymentService.DEPOSIT.Bank.Auto.CreateTransaction(req);
       //             return res.status(200).json(submit);
       //         } catch (e) {
       //             console.log(e);
       //             return res.status(200).json(RESP_DATA.ERROR(
       //                 CODE_ENUM.ERROR_SERVER.WRONG,
       //                 TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
       //             ));
       //         }
       //     }
       // },
       Manual: {
              CreateTransaction: async (req, res) => {
                     const validator = PaymentValidator.WITHDRAW.Bank.Manual.CreateTransaction(req.body);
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
                            const submit = await PaymentService.WITHDRAW.Bank.Manual.CreateTransaction(req);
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
