const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { App_User_Validate, Agent_User_Validate } = require("@Validations/cms/class.validate");

const paramValidator = new Agent_User_Validate();

module.exports = {
       GetAgentInfo: function (params) {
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
       GetListAgentUser: function (params) {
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
       UpdateAgentInfo: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     name: "Họ và tên không hợp lệ.",
                     "name.min": "Tên phải chứa ít nhất 1 ký tự.",
                     "name.max": "Tên phải chứa tối đa 50 ký tự.",
                     username: "Tên người dùng không hợp lệ.",
                     "username.min": "Tên người dùng phải chứa ít nhất 1 ký tự.",
                     "username.max": "Tên người dùng phải chứa tối đa 20 ký tự.",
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
       CreateAgentUser: function (params) {
              const messages = {
                     name: "Họ và tên không hợp lệ.",
                     "name.required": "Họ và tên không được để trống.",
                     "name.min": "Tên phải chứa ít nhất 8 ký tự.",
                     "name.max": "Tên phải chứa tối đa 50 ký tự.",
                     username: "Tên người dùng không hợp lệ.",
                     "username.required": "Tên người dùng không được để trống.",
                     "username.min": "Tên người dùng phải chứa ít nhất 5 ký tự.",
                     "username.max": "Tên người dùng phải chứa tối đa 20 ký tự.",
                     referral_code: "Mã giới thiệu không hợp lệ.",
                     "referral_code.min": "Mã giới thiệu phải chứa ít nhất 3 ký tự.",
                     "referral_code.max": "Mã giới thiệu phải chứa tối đa 20 ký tự.",
                     phone: "Số điện thoại không hợp lệ.",
                     "phone.required": "Số điện thoại không được để trống.",
                     "phone.min": "Số điện thoại phải chứa ít nhất 10 ký tự.",
                     "phone.max": "Số điện thoại phải chứa tối đa 14 ký tự.",
                     email: "Email không hợp lệ.",
                     "email.required": "Email không được để trống.",
                     password: "Mật khẩu không hợp lệ.",
                     "password.required": "Mật khẩu không được để trống.",
                     "password.min": "Mật khẩu phải chứa ít nhất 5 ký tự.",
                     "password.max": "Mật khẩu phải chứa tối đa 30 ký tự.",
              };

              register("name", function (param) {
                     return paramValidator.val_name(param);
              });
              register("username", function (param) {
                     return paramValidator.val_username(param);
              });
              register("phone", function (param) {
                     return paramValidator.val_phone(param);
              });
              register("email", function (param) {
                     return paramValidator.val_email(param);
              });
              register("referral_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            name: ["required", "name", "min:8", "max:50"],
                            username: ["required", "username", "min:5", "max:20"],
                            referral_code: ["referral_code", "min:3", "max:20"],
                            phone: ["required", "phone", "min:10", "max:14"],
                            email: ["required", "email"],
                            password: ["required", Password.create().min(5), "max:30"],
                     },
                     messages,
              );
       },
       UpdateAgentPassword: function (params) {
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
       UpdateAgentConfig: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     percent_game_system: "Phần trăm hoa hồng của các trò chơi hệ thống không hợp lệ.",
                     "percent_game_system.required":
                            "Phần trăm hoa hồng của các trò chơi hệ thống không được để trống.",
                     percent_game_api: "Phần trăm hoa hồng của các trò chơi api không hợp lệ.",
                     "percent_game_api.required": "Phần trăm hoa hồng của các trò chơi api không được để trống.",
                     percent_game_lottery: "Phần trăm hoa hồng của các trò chơi xổ số không hợp lệ.",
                     "percent_game_lottery.required": "Phần trăm hoa hồng của các trò chơi xổ số không được để trống.",
                     percent_game_sport: "Phần trăm hoa hồng của các trò chơi thể thao không hợp lệ.",
                     "percent_game_sport.required": "Phần trăm hoa hồng của các trò chơi thể thao không được để trống.",
              };

              register("percent_game_system", function (param) {
                     return paramValidator.val_decimal(param);
              });
              register("percent_game_api", function (param) {
                     return paramValidator.val_decimal(param);
              });
              register("percent_game_lottery", function (param) {
                     return paramValidator.val_decimal(param);
              });
              register("percent_game_sport", function (param) {
                     return paramValidator.val_decimal(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                            percent_game_system: ["required", "percent_game_system"],
                            percent_game_api: ["required", "percent_game_api"],
                            percent_game_lottery: ["required", "percent_game_lottery"],
                            percent_game_sport: ["required", "percent_game_sport"],
                     },
                     messages,
              );
       },
};
