const GameTransferService = require("@Services/game_api/game_transfer.service");
const GameTransferValidator = require("@Validations/app/game_transfer.validate");

module.exports = {
    // Wallet Transfer - tương tự backend-tcg
    WalletTransfer: async (req, res) => {
        try {
            const validator = GameTransferValidator.WalletTransfer(req.body);
            if (!validator.stopOnFirstFailure().validate()) {
                return res.status(200).json(
                    RESP_DATA.ERROR(
                        CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                        validator.errors().first(),
                        TEXT_ENUM.ERROR_FORM.INVALID_FIELD
                    )
                );
            }

            const data = await GameTransferService.WalletTransfer(req.user, req.body);
            return res.status(200).json(data);
        } catch (error) {
            console.log("WalletTransfer controller error:", error);
            return res.status(200).json(
                RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_SERVER.WRONG,
                    TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
                )
            );
        }
    },

    // Lấy số dư game - tương tự backend-tcg wallets
    GetGameBalance: async (req, res) => {
        try {
            const product_type = req.params.id;
            
            if (!product_type) {
                return res.status(200).json(
                    RESP_DATA.ERROR(
                        CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                        "Thiếu tham số product_type!",
                        TEXT_ENUM.ERROR_FORM.INVALID_FIELD
                    )
                );
            }

            const data = await GameTransferService.GetGameBalance(req.user, product_type);
            return res.status(200).json(data);
        } catch (error) {
            console.log("GetGameBalance controller error:", error);
            return res.status(200).json(
                RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_SERVER.WRONG,
                    TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
                )
            );
        }
    },

    // Return All Points to Provider - tương tự backendauto
    ReturnAllPointsToProvider: async (req, res) => {
        try {
            const data = await GameTransferService.ReturnAllPointsToProvider(req.user);
            return res.status(200).json(data);
        } catch (error) {
            console.log("ReturnAllPointsToProvider controller error:", error);
            return res.status(200).json(
                RESP_DATA.ERROR(
                    CODE_ENUM.ERROR_SERVER.WRONG,
                    TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
                )
            );
        }
    }
};
