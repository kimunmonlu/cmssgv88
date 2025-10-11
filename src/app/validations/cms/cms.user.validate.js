const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Cms_User_Validate } = require("@Validations/cms/class.validate");

const paramValidator = new Cms_User_Validate();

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
       GetListCmsUser: function (params) {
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
                     phone: "Số điện thoại không hợp lệ.",
                     "phone.min": "Số điện thoại phải chứa ít nhất 1 ký tự.",
                     "phone.max": "Số điện thoại phải chứa tối đa 14 ký tự.",
                     email: "Email không hợp lệ.",
                     "email.min": "Email phải chứa ít nhất 1 ký tự.",
                     "email.max": "Email phải chứa tối đa 50 ký tự.",
                     position: "Chức vụ không hợp lệ.",
                     "position.min": "Chức vụ phải chứa ít nhất 1 ký tự.",
                     "position.max": "Chức vụ phải chứa tối đa 50 ký tự.",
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
              register("phone", function (param) {
                     return paramValidator.val_phone(param);
              });
              register("email", function (param) {
                     return paramValidator.val_email(param);
              });
              register("position", function (param) {
                     return paramValidator.val_name(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                            account_type: ["account_type"],
                            name: ["name", "min:1", "max:50"],
                            username: ["username", "min:1", "max:20"],
                            phone: ["phone", "min:1", "max:14"],
                            email: ["email", "min:1", "max:50"],
                            position: ["position", "min:1", "max:50"],
                     },
                     messages,
              );
       },
       UpdateUserPassword: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     password: "Mật khẩu không hợp lệ.",
                     "password.required": "Mật khẩu không được để trống.",
                     "password.min": "Mật khẩu phải chứa ít nhất 5 ký tự.",
                     "password.max": "Mật khẩu phải chứa tối đa 30 ký tự.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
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
       CreateCmsUser: function (params) {
              const messages = {
                     name: "Tên không được chứa ký tự đặc biệt.",
                     "name.required": "Tên không được để trống.",
                     "name.min": "Tên phải chứa ít nhất 8 ký tự.",
                     "name.max": "Tên phải chứa tối đa 50 ký tự.",
                     username: "Tên đăng nhập không được chứa ký tự đặc biệt.",
                     "username.required": "Tên đăng nhập không được để trống.",
                     "username.min": "Tên đăng nhập phải chứa ít nhất 5 ký tự.",
                     "username.max": "Tên đăng nhập phải chứa tối đa 20 ký tự.",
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
                     position: "Chức vụ không hợp lệ.",
                     "position.required": "Chức vụ không được để trống.",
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
              register("ref_code", function (param) {
                     return paramValidator.val_username(param);
              });
              register("position", function (param) {
                     return paramValidator.val_name(param);
              });

              return make(
                     params,
                     {
                            name: ["required", "name", "min:8", "max:50"],
                            username: ["required", "username", "min:5", "max:20"],
                            phone: ["required", "phone", "min:10", "max:14"],
                            email: ["required", "email"],
                            password: ["required", Password.create().min(5), "max:30"],
                            position: ["required", "position"],
                     },
                     messages,
              );
       },
       UpdateUserPermission: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     permissions: "Danh sách quyền không hợp lệ.",
                     "permissions.required": "Danh sách quyền không được để trống.",
                     "permissions.array": "Danh sách quyền phải là một mảng.",
                     "permissions.*": "Mỗi quyền phải là một chuỗi ký tự.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            id: ["required", "id"],
                            permissions: "required|array",
                            "permissions.*": "string",
                     },
                     messages,
              );
       },
};
