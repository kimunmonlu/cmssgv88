const { make, register, setTranslationObject } = require("simple-body-validator");
const { Payment_Validate } = require("@Validations/app/class.validate");
const paramValidator = new Payment_Validate();

module.exports = {
       GetDepositList: function (params) {
              const messages = {
                     page: "Số trang không hợp lệ.",
                     "page.required": "Số trang không được để trống.",
                     limit: "Giới hạn không hợp lệ.",
                     "limit.required": "Giới hạn không được để trống.",
              };

              register("page", function (param) {
                     return paramValidator.val_page(param);
              });
              register("limit", function (param) {
                     return paramValidator.val_limit(param);
              });

              return make(
                     params,
                     {
                            page: ["page"],
                            limit: ["limit"],
                     },
                     messages,
              );
       },
       GetWithdrawList: function (params) {
              const messages = {
                     page: "Số trang không hợp lệ.",
                     "page.required": "Số trang không được để trống.",
                     limit: "Giới hạn không hợp lệ.",
                     "limit.required": "Giới hạn không được để trống.",
              };

              register("page", function (param) {
                     return paramValidator.val_page(param);
              });
              register("limit", function (param) {
                     return paramValidator.val_limit(param);
              });

              return make(
                     params,
                     {
                            page: ["page"],
                            limit: ["limit"],
                     },
                     messages,
              );
       },
       UpdateWithdrawOrder: function (params) {
              const messages = {
                     transaction_id: "Mã giao dịch không hợp lệ.",
                     "transaction_id.required": "Mã giao dịch không được để trống.",
                     "transaction_id.string": "Mã giao dịch phải là chuỗi ký tự.",
                     status: "Trạng thái không hợp lệ.",
                     "status.required": "Trạng thái không được để trống.",
                     "status.string": "Trạng thái phải là chuỗi ký tự.",
              };

              return make(
                     params,
                     {
                            transaction_id: ["required", "string"],
                            status: ["required", "string"],
                     },
                     messages,
              );
       },
       PaymentConfig: {
              GetSystemBankSupportList: function (params) {
                     const messages = {
                            page: "Số trang không hợp lệ.",
                            "page.required": "Số trang không được để trống.",
                            limit: "Giới hạn không hợp lệ.",
                            "limit.required": "Giới hạn không được để trống.",
                     };

                     register("page", function (param) {
                            return paramValidator.val_page(param);
                     });
                     register("limit", function (param) {
                            return paramValidator.val_limit(param);
                     });

                     return make(
                            params,
                            {
                                   page: ["page"],
                                   limit: ["limit"],
                            },
                            messages,
                     );
              }
       }
};
