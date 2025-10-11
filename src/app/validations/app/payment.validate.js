const { make, register, setTranslationObject } = require("simple-body-validator");
const { Payment_Validate } = require("@Validations/app/class.validate");
const paramValidator = new Payment_Validate();

module.exports = {
       DEPOSIT: {
              Bank: {
                     Auto: {
                            CreateTransaction: function (params) {
                                   const messages = {
                                          amount: "Số tiền không hợp lệ.",
                                          "amount.required": "Số tiền không được để trống.",
                                          "amount.numeric": "Số tiền phải là số.",
                                   };

                                   return make(
                                          params,
                                          {
                                                 amount: ["required", "strict", "numeric"],
                                          },
                                          messages,
                                   );
                            },
                     },
              },
              QrCode: {
                     Auto: {
                            CreateTransaction: function (params) {
                                   const messages = {
                                          amount: "Số tiền không hợp lệ.",
                                          "amount.required": "Số tiền không được để trống.",
                                          "amount.numeric": "Số tiền phải là số.",
                                   };

                                   return make(
                                          params,
                                          {
                                                 amount: ["required", "strict", "numeric"],
                                          },
                                          messages,
                                   );
                            },
                     },
              },
              Usdt: {
                     Auto: {
                            CreateTransaction: function (params) {
                                   const messages = {
                                          network: "Mạng lưới không hợp lệ.",
                                          "network.required": "Mạng lưới không được để trống.",
                                          "network.min": "Mạng lưới phải chứa ít nhất 2 ký tự.",
                                   };

                                   return make(
                                          params,
                                          {
                                                 network: ["required", "string", "min:2"],
                                          },
                                          messages,
                                   );
                            },
                     },
              },
       },
       WITHDRAW: {
              Bank: {
                     Manual: {
                            CreateTransaction: function (params) {
                                   const messages = {
                                          amount: "Số tiền không hợp lệ.",
                                          "amount.required": "Số tiền không được để trống.",
                                          "amount.numeric": "Số tiền phải là số.",
                                          bank_code: "Mã ngân hàng không hợp lệ.",
                                          "bank_code.required": "Mã ngân hàng không được để trống.",
                                          "bank_code.min": "Mã ngân hàng phải chứa ít nhất 1 ký tự.",
                                          "bank_code.max": "Mã ngân hàng phải chứa tối đa 10 ký tự.",
                                          bank_account_number: "Số tài khoản không hợp lệ.",
                                          "bank_account_number.required": "Số tài khoản không được để trống.",
                                          "bank_account_number.min": "Số tài khoản phải chứa ít nhất 3 ký tự.",
                                          "bank_account_number.max": "Số tài khoản phải chứa tối đa 30 ký tự.",
                                          bank_account_name: "Tên tài khoản không hợp lệ.",
                                          "bank_account_name.required": "Tên tài khoản không được để trống.",
                                          "bank_account_name.min": "Tên tài khoản phải chứa ít nhất 5 ký tự.",
                                          "bank_account_name.max": "Tên tài khoản phải chứa tối đa 30 ký tự.",
                                          otp: "Mã OTP không hợp lệ.",
                                          "otp.required": "Mã OTP không được để trống.",
                                          "otp.numeric": "Mã OTP phải là số.",
                                   };

                                   return make(
                                          params,
                                          {
                                                 amount: ["required", "strict", "numeric"],
                                                 bank_code: ["required", "strict", "string", "min:1", "max:10"],
                                                 bank_account_number: ["required", "string", "min:3", "max:30"],
                                                 bank_account_name: ["required", "string", "min:5", "max:30"],
                                                 otp: ["required", "strict", "numeric"],
                                          },
                                          messages,
                                   );
                            },
                     },
              },
       },
       GetFinanceList: function (params) {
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
};
