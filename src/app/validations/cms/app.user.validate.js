const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { App_User_Validate } = require("@Validations/cms/class.validate");

const paramValidator = new App_User_Validate();

module.exports = {
       GetUserInfo: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                     },
                     messages,
              );
       },
       GetListAppUser: function (params) {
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
       UpdateUserAvatar: function (params) {
              const messages = {
                     image: "File ảnh không hợp lệ.",
                     "image.required": "File ảnh không được để trống.",
              };

              register("image", function (param) {
                     return paramValidator.val_file_image(param);
              });

              return make(
                     params,
                     {
                            image: ["image", "required"],
                     },
                     messages,
              );
       },
       UpdateUserInfo: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     name: "Tên không hợp lệ.",
                     "name.min": "Tên phải chứa ít nhất 1 ký tự.",
                     "name.max": "Tên phải chứa tối đa 50 ký tự.",
                     username: "Tên đăng nhập không được chứa ký tự đặc biệt.",
                     "username.min": "Tên đăng nhập phải chứa ít nhất 1 ký tự.",
                     "username.max": "Tên đăng nhập phải chứa tối đa 20 ký tự.",
                     account_type: "Loại tài khoản không hợp lệ.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              register("account_type", function (param) {
                     return paramValidator.val_account_type(param);
              });
              register("name", function (param) {
                     return paramValidator.val_name(param);
              });
              register("username", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                            account_type: ["account_type"],
                            name: ["name", "min:1", "max:50"],
                            username: ["username", "min:1", "max:20"],
                     },
                     messages,
              );
       },
       UpdateUserPassword: function (params) {
              const messages = {
                     password: "Mật khẩu không hợp lệ.",
                     "password.required": "Mật khẩu không được để trống.",
                     "password.min": "Mật khẩu phải chứa ít nhất 5 ký tự.",
                     "password.max": "Mật khẩu phải chứa tối đa 30 ký tự.",
              };

              return make(
                     params,
                     {
                            password: ["required", Password.create().min(5), "max:30"],
                     },
                     messages,
              );
       },
       UpdateUserBalance: function (params) {
              const messages = {
                     balance: "Số dư không hợp lệ.",
                     "balance.required": "Số dư không được để trống.",
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
              };

              register("balance", function (param) {
                     return paramValidator.val_amount(param);
              });
              register("id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                            balance: ["required", "balance"],
                     },
                     messages,
              );
       },
       GetUserTipHistory: function (params) {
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
       GetListBalanceFluct: function (params) {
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
