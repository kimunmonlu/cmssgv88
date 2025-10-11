const PaymentService = require("@Services/payment/payment.service");
const BankController = require("./deposit/bank.controller");
const QrCodeController = require("./deposit/qrcode.controller");
const UsdtController = require("./deposit/usdt.controller");

module.exports = {
       GetConfig: async (req, res) => {
              try {
                     const getData = await PaymentService.DEPOSIT.GetConfig();
                     return res.status(200).json(RESP_DATA.SUCCESS(getData, TEXT_ENUM.SUCCESS));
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
              Auto: BankController.Auto,
              Manual: BankController.Manual,
       },
       QrCode: {
              Auto: QrCodeController.Auto,
              Manual: QrCodeController.Manual,
       },
       Usdt: {
              Auto: UsdtController.Auto,
              Manual: UsdtController.Manual,
       },
};
