const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { App_Setting_Validate } = require("@Validations/cms/class.validate");

const paramValidator = new App_Setting_Validate();

module.exports = {
       // GetUserInfo: function (params) {
       //     setTranslationObject({
       //         en: {
       //             id: 'The :attribute invalid value.',
       //         }
       //     });
       //     // custom field => id
       //     register('id', function (param) { return paramValidator.val_id(param) });

       //     return make(params, {
       //         id: ['required', 'id']
       //     });
       // },
       GetListAppSetting: function (params) {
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
       CreateAppSetting: function (params) {
              const messages = {
                     tag: "Tag không hợp lệ.",
                     "tag.required": "Tag không được để trống.",
                     type: "Loại giá trị không hợp lệ.",
                     "type.required": "Loại giá trị không được để trống.",
                     key: "Khóa cài đặt không hợp lệ.",
                     "key.required": "Khóa cài đặt không được để trống.",
                     value: "Giá trị không hợp lệ.",
                     "value.required": "Giá trị không được để trống.",
              };

              register("tag", function (param) {
                     return paramValidator.val_tag(param);
              });
              register("type", function (param) {
                     return paramValidator.val_type(param);
              });
              register("key", function (param) {
                     return paramValidator.val_key(param);
              });
              register("value", function (param) {
                     return paramValidator.val_value(param);
              });

              return make(
                     params,
                     {
                            tag: ["tag", "required"],
                            type: ["type", "required"],
                            key: ["key", "required"],
                            value: ["value", "required"],
                     },
                     messages,
              );
       },
       UpdateAppSetting: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     tag: "Tag không hợp lệ.",
                     "tag.required": "Tag không được để trống.",
                     type: "Loại giá trị không hợp lệ.",
                     "type.required": "Loại giá trị không được để trống.",
                     key: "Khóa cài đặt không hợp lệ.",
                     "key.required": "Khóa cài đặt không được để trống.",
                     value: "Giá trị không hợp lệ.",
                     "value.required": "Giá trị không được để trống.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              register("tag", function (param) {
                     return paramValidator.val_tag(param);
              });
              register("type", function (param) {
                     return paramValidator.val_type(param);
              });
              register("key", function (param) {
                     return paramValidator.val_key(param);
              });
              register("value", function (param) {
                     return paramValidator.val_value(param);
              });

              return make(
                     params,
                     {
                            id: ["id", "required"],
                            tag: ["tag", "required"],
                            type: ["type", "required"],
                            key: ["key", "required"],
                            value: ["value", "required"],
                     },
                     messages,
              );
       },
       DeleteAppSetting: function (params) {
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
                            id: ["id", "required"],
                     },
                     messages,
              );
       },
};
