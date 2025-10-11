const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { User_Validate } = require("@Validations/app/class.validate");
const paramValidator = new User_Validate();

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
       GetListUser: function (params) {
              const messages = {
                     page: "Số trang không hợp lệ.",
                     "page.required": "Số trang không được để trống.",
                     limit: "Giới hạn không hợp lệ.",
                     "limit.required": "Giới hạn không được để trống.",
                     sort: "Sắp xếp không hợp lệ.",
                     "sort.required": "Sắp xếp không được để trống.",
                     name: "Họ và tên không hợp lệ.",
                     "name.min": "Tên phải chứa ít nhất 8 ký tự.",
                     "name.max": "Tên phải chứa tối đa 50 ký tự.",
                     username: "Tên người dùng không hợp lệ.",
                     "username.min": "Tên người dùng phải chứa ít nhất 5 ký tự.",
                     "username.max": "Tên người dùng phải chứa tối đa 20 ký tự.",
                     phone: "Số điện thoại không hợp lệ.",
                     "phone.min": "Số điện thoại phải chứa ít nhất 10 ký tự.",
                     "phone.max": "Số điện thoại phải chứa tối đa 14 ký tự.",
                     email: "Email không hợp lệ.",
              };

              register("page", function (param) {
                     return paramValidator.val_page(param);
              });
              register("limit", function (param) {
                     return paramValidator.val_limit(param);
              });
              register("sort", function (param) {
                     return paramValidator.val_sort(param);
              });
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

              return make(
                     params,
                     {
                            page: ["page"],
                            limit: ["limit"],
                            sort: ["sort"],
                            name: ["name", "min:8", "max:50"],
                            username: ["username", "min:5", "max:20"],
                            phone: ["phone", "min:10", "max:14"],
                            email: ["email"],
                     },
                     messages,
              );
       },
       CheckValidNickname: function (params) {
              const messages = {
                     nickname: "Tên người dùng không hợp lệ.",
                     "nickname.required": "Tên người dùng không được để trống.",
              };

              register("nickname", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            nickname: ["required", "nickname"],
                     },
                     messages,
              );
       },
};
