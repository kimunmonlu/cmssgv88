const { make, register, setTranslationObject } = require("simple-body-validator");
const { GameTransfer_Validate } = require("@Validations/app/class.validate");
const paramValidator = new GameTransfer_Validate();

module.exports = {
    WalletTransfer: function (params) {
        const messages = {
            amount: "Số tiền không hợp lệ.",
            "amount.required": "Số tiền không được để trống.",
            type: "Loại game không hợp lệ.",
            "type.required": "Loại game không được để trống.",
            transferType: "Loại chuyển quỹ không hợp lệ.",
            "transferType.required": "Loại chuyển quỹ không được để trống.",
        };

        register("amount", function (param) {
            return paramValidator.val_amount(param);
        });
        register("type", function (param) {
            return paramValidator.val_product_type(param);
        });
        register("transferType", function (param) {
            return paramValidator.val_transfer_type(param);
        });

        return make(
            params,
            {
                amount: ["required", "amount"],
                type: ["required", "type"],
                transferType: ["required", "transferType"],
            },
            messages,
        );
    },

    GetGameBalance: function (params) {
        const messages = {
            product_type: "Loại game không hợp lệ.",
            "product_type.required": "Loại game không được để trống.",
        };

        register("product_type", function (param) {
            return paramValidator.val_product_type(param);
        });

        return make(
            params,
            {
                product_type: ["required", "product_type"],
            },
            messages,
        );
    },
};
