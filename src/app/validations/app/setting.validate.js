const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Setting_Validate } = require("@Validations/app/class.validate");

const paramValidator = new Setting_Validate();

module.exports = {
       GetAppSetting: function (params) {
              const messages = {
                     keys: "Danh sách khóa không hợp lệ.",
                     "keys.required": "Danh sách khóa không được để trống.",
              };

              return make(
                     params,
                     {
                            keys: ["string", "required"],
                     },
                     messages,
              );
       }
};
