const PaymentService = require("@Services/payment/payment.service");
const BankController = require("./withdraw/bank.controller");

module.exports = {
       GetConfig: async (req, res) => {
              try {
                     const getData = await PaymentService.WITHDRAW.GetConfig();
                     return res.status(200).json(RESP_DATA.SUCCESS(getData, "success"));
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
       Bank: {
              // Auto: BankController.Auto,
              Manual: BankController.Manual,
       },
       // QrCode: {
       //     Auto: QrCodeController.Auto,
       //     Manual: QrCodeController.Manual
       // },
       // Usdt: {
       //     Auto: UsdtController.Auto,
       //     Manual: UsdtController.Manual
       // }
};
