const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Auth_Validate } = require("@Validations/app/class.validate");
const paramValidator = new Auth_Validate();

module.exports = {
       CheckCaptcha: function (params) {
              const messages = {
                     type: "Loại captcha không hợp lệ.",
                     "type.min": "Loại captcha phải chứa ít nhất 3 ký tự.",
                     "type.max": "Loại captcha phải chứa tối đa 20 ký tự.",
                     "type.required": "Loại captcha không được để trống.",
                     captcha: "Mã captcha không hợp lệ.",
                     "captcha.min": "Mã captcha phải chứa ít nhất 5 ký tự.",
                     "captcha.max": "Mã captcha phải chứa tối đa 6 ký tự.",
                     "captcha.required": "Mã captcha không được để trống.",
              };

              register("type", function (param) {
                     return paramValidator.val_username(param);
              });
              register("captcha", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            type: ["required", "type", "min:3", "max:20"],
                            captcha: ["required", "type", "min:5", "max:6"],
                     },
                     messages,
              );
       },
};
