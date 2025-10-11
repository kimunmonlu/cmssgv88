const moment = require("moment-timezone");
moment.tz.setDefault("Asia/Ho_Chi_Minh");
const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { App_Permission_Validate } = require("@Validations/cms/class.validate");
const paramValidator = new App_Permission_Validate();

module.exports = {
       GetListGroups: function (params) {
              const messages = {
                     page: "Số trang không hợp lệ.",
                     "page.required": "Số trang không được để trống.",
                     limit: "Giới hạn không hợp lệ.",
                     "limit.required": "Giới hạn không được để trống.",
                     sort: "Sắp xếp không hợp lệ.",
                     from: "Ngày bắt đầu không hợp lệ.",
                     "from.min": "Ngày bắt đầu phải chứa ít nhất 8 ký tự.",
                     "from.max": "Ngày bắt đầu phải chứa tối đa 10 ký tự.",
                     to: "Ngày kết thúc không hợp lệ.",
                     "to.min": "Ngày kết thúc phải chứa ít nhất 8 ký tự.",
                     "to.max": "Ngày kết thúc phải chứa tối đa 10 ký tự.",
                     id: "ID không hợp lệ.",
                     name: "Tên không hợp lệ.",
                     "name.min": "Tên phải chứa ít nhất 1 ký tự.",
                     "name.max": "Tên phải chứa tối đa 70 ký tự.",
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
              register("from", function (param) {
                     return paramValidator.val_from(param);
              });
              register("to", function (param) {
                     return paramValidator.val_to(param);
              });
              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              register("name", function (param) {
                     return paramValidator.val_name(param);
              });

              return make(
                     params,
                     {
                            page: ["page"],
                            limit: ["limit"],
                            sort: ["sort"],
                            from: ["from", "min:8", "max:10"],
                            to: ["to", "min:8", "max:10"],
                            id: ["id"],
                            name: ["name", "min:1", "max:70"],
                     },
                     messages,
              );
       },
       GetGroupInfo: function (params) {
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
       GetListPermissions: function (params) {
              const messages = {
                     page: "Số trang không hợp lệ.",
                     "page.required": "Số trang không được để trống.",
                     limit: "Giới hạn không hợp lệ.",
                     "limit.required": "Giới hạn không được để trống.",
                     sort: "Sắp xếp không hợp lệ.",
                     from: "Ngày bắt đầu không hợp lệ.",
                     "from.min": "Ngày bắt đầu phải chứa ít nhất 8 ký tự.",
                     "from.max": "Ngày bắt đầu phải chứa tối đa 10 ký tự.",
                     to: "Ngày kết thúc không hợp lệ.",
                     "to.min": "Ngày kết thúc phải chứa ít nhất 8 ký tự.",
                     "to.max": "Ngày kết thúc phải chứa tối đa 10 ký tự.",
                     id: "ID không hợp lệ.",
                     name: "Tên không hợp lệ.",
                     "name.min": "Tên phải chứa ít nhất 1 ký tự.",
                     "name.max": "Tên phải chứa tối đa 70 ký tự.",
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
              register("from", function (param) {
                     return paramValidator.val_from(param);
              });
              register("to", function (param) {
                     return paramValidator.val_to(param);
              });
              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              register("name", function (param) {
                     return paramValidator.val_name(param);
              });

              return make(
                     params,
                     {
                            page: ["page"],
                            limit: ["limit"],
                            sort: ["sort"],
                            from: ["from", "min:8", "max:10"],
                            to: ["to", "min:8", "max:10"],
                            id: ["id"],
                            name: ["name", "min:1", "max:70"],
                     },
                     messages,
              );
       },
       GetPermissionInfo: function (params) {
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
       CreatePermission: function (params) {
              const messages = {
                     name: "Tên quyền không hợp lệ.",
                     "name.required": "Tên quyền không được để trống.",
                     "name.min": "Tên quyền phải chứa ít nhất 8 ký tự.",
                     "name.max": "Tên quyền phải chứa tối đa 50 ký tự.",
                     permission: "Quyền không hợp lệ.",
                     "permission.required": "Quyền không được để trống.",
              };

              register("name", function (param) {
                     return paramValidator.val_name(param);
              });
              register("permission", function (param) {
                     return paramValidator.val_permission_allow(param);
              });

              return make(
                     params,
                     {
                            name: ["required", "name", "min:8", "max:50"],
                            permission: ["required", "permission"],
                     },
                     messages,
              );
       },
};
