const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Auth_Validate } = require("@Validations/agent/class.validate");
const paramValidator = new Auth_Validate();

module.exports = {
       CheckToken: function (params) {
              const messages = {
                     token: "Token không hợp lệ.",
                     "token.min": "Token phải chứa ít nhất 10 ký tự.",
                     "token.required": "Token không được để trống.",
              };

              return make(
                     params,
                     {
                            token: ["required", "string", "min:10"],
                     },
                     messages,
              );
       },
       LoginAccount: function (params) {
              const messages = {
                     username: "Tên người dùng không hợp lệ.",
                     "username.min": "Tên phải chứa ít nhất 5 ký tự.",
                     "username.max": "Tên phải chứa tối đa 20 ký tự.",
                     "username.required": "Tên người dùng không được để trống.",
                     password: "Mật khẩu không hợp lệ.",
                     "password.min": "Mật khẩu phải chứa ít nhất 5 ký tự.",
                     "password.max": "Mật khẩu phải chứa tối đa 30 ký tự.",
                     "password.required": "Mật khẩu không được để trống.",
              };

              register("username", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            username: ["required", "username", "min:5", "max:20"],
                            password: ["required", Password.create().min(5), "max:30"],
                     },
                     messages,
              );
       },
       ChangePassword: function (params) {
              const messages = {
                     old_password: "Mật khẩu cũ không hợp lệ.",
                     "old_password.min": "Mật khẩu cũ phải chứa ít nhất 5 ký tự.",
                     "old_password.max": "Mật khẩu cũ phải chứa tối đa 30 ký tự.",
                     "old_password.required": "Mật khẩu cũ không được để trống.",

                     new_password: "Mật khẩu mới không hợp lệ.",
                     "new_password.min": "Mật khẩu mới phải chứa ít nhất 5 ký tự.",
                     "new_password.max": "Mật khẩu mới phải chứa tối đa 30 ký tự.",
                     "new_password.required": "Mật khẩu mới không được để trống.",
              };

              return make(
                     params,
                     {
                            old_password: ["required", Password.create().min(5), "max:30"],
                            new_password: ["required", Password.create().min(5), "max:30"],
                     },
                     messages,
              );
       },
       RecoverPassword: function (params) {
              const messages = {
                     username: "Tên người dùng không hợp lệ.",
                     "username.min": "Tên phải chứa ít nhất 5 ký tự.",
                     "username.max": "Tên phải chứa tối đa 30 ký tự.",
                     "username.required": "Tên người dùng không được để trống.",
                     password: "Mật khẩu không hợp lệ.",
                     "password.min": "Mật khẩu phải chứa ít nhất 5 ký tự.",
                     "password.max": "Mật khẩu phải chứa tối đa 30 ký tự.",
                     "password.required": "Mật khẩu không được để trống.",
                     otp: "Mã OTP không hợp lệ.",
                     "otp.min": "Mã OTP phải chứa ít nhất 5 ký tự.",
                     "otp.max": "Mã OTP phải chứa tối đa 6 ký tự.",
                     "otp.required": "Mã OTP không được để trống.",
              };

              register("username", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            username: ["required", "username", "min:5", "max:30"],
                            password: ["required", Password.create().min(5), "max:30"],
                            otp: ["required", "username", "min:5", "max:6"],
                     },
                     messages,
              );
       },
};
