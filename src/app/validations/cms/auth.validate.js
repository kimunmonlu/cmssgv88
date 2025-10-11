const { make, register, Password } = require("simple-body-validator");
const { Auth_Validate } = require("@Validations/cms/class.validate");
const paramValidator = new Auth_Validate();

const messages = {
       required: ":attribute không được để trống",
       string: ":attribute phải là chuỗi ký tự",
       min: ":attribute phải chứa ít nhất :min ký tự",
       max: ":attribute không được vượt quá :max ký tự",
       email: ":attribute không đúng định dạng email",
       name: ":attribute không được chứa ký tự đặc biệt",
       username: ":attribute không được chứa ký tự đặc biệt",
       phone: ":attribute không đúng định dạng số điện thoại",
};

module.exports = {
       CheckToken: function (params) {
              return make(
                     params,
                     {
                            token: ["required", "string", "min:10"],
                     },
                     messages,
              );
       },
       LoginAccount: function (params) {
              register("username", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            username: ["required", "username", "min:5", "max:20"],
                            password: ["required", Password.create().min(1), "max:100"],
                     },
                     {
                            ...messages,
                            "password.min": "Mật khẩu phải chứa ít nhất :min ký tự",
                     },
              );
       },
       RegisterAccount: function (params) {
              register("name", function (param) {
                     return paramValidator.val_name(param);
              });
              register("username", function (param) {
                     return paramValidator.val_username(param);
              });
              register("phone", function (param) {
                     return paramValidator.val_phone(param);
              });

              return make(
                     params,
                     {
                            name: ["required", "name", "min:8", "max:50"],
                            username: ["required", "username", "min:5", "max:20"],
                            phone: ["required", "phone", "min:10", "max:14"],
                            email: ["required", "email"],
                            password: ["required", Password.create().min(5), "max:100"],
                     },
                     {
                            ...messages,
                            "password.min": "Mật khẩu phải chứa ít nhất :min ký tự",
                     },
              );
       },
       ChangePassword: function (params) {
              return make(
                     params,
                     {
                            old_password: ["required", Password.create().min(5), "max:100"],
                            new_password: ["required", Password.create().min(5), "max:100"],
                     },
                     {
                            ...messages,
                            "old_password.min": "Mật khẩu cũ phải chứa ít nhất :min ký tự",
                            "new_password.min": "Mật khẩu mới phải chứa ít nhất :min ký tự",
                     },
              );
       },
};
