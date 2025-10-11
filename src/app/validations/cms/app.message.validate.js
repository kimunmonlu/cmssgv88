const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { App_Message_Validate } = require("@Validations/cms/class.validate");

const paramValidator = new App_Message_Validate();

module.exports = {
       GetMessageInfo: function (params) {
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
       GetListMessage: function (params) {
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
       CreateMessage: function (params) {
              const messages = {
                     uid: "ID người dùng không hợp lệ.",
                     "uid.required": "ID người dùng không được để trống.",
                     title: "Tiêu đề không hợp lệ.",
                     "title.required": "Tiêu đề không được để trống.",
                     "title.min": "Tiêu đề phải chứa ít nhất 1 ký tự.",
                     "title.max": "Tiêu đề phải chứa tối đa 255 ký tự.",
                     content: "Nội dung không hợp lệ.",
                     "content.required": "Nội dung không được để trống.",
                     "content.min": "Nội dung phải chứa ít nhất 1 ký tự.",
                     "content.max": "Nội dung phải chứa tối đa 1000 ký tự.",
              };

              register("uid", function (param) {
                     return paramValidator.val_id(param);
              });
              register("title", function (param) {
                     return paramValidator.val_title(param);
              });
              register("content", function (param) {
                     return paramValidator.val_content(param);
              });

              return make(
                     params,
                     {
                            uid: ["uid", "required"],
                            title: ["title", "required", "min:1", "max:255"],
                            content: ["content", "required", "min:1", "max:1000"],
                     },
                     messages,
              );
       },
       UpdateMessage: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     "id.required": "ID không được để trống.",
                     uid: "ID người dùng không hợp lệ.",
                     "uid.required": "ID người dùng không được để trống.",
                     title: "Tiêu đề không hợp lệ.",
                     "title.required": "Tiêu đề không được để trống.",
                     "title.min": "Tiêu đề phải chứa ít nhất 1 ký tự.",
                     "title.max": "Tiêu đề phải chứa tối đa 255 ký tự.",
                     content: "Nội dung không hợp lệ.",
                     "content.required": "Nội dung không được để trống.",
                     "content.min": "Nội dung phải chứa ít nhất 1 ký tự.",
                     "content.max": "Nội dung phải chứa tối đa 1000 ký tự.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              register("uid", function (param) {
                     return paramValidator.val_id(param);
              });
              register("title", function (param) {
                     return paramValidator.val_title(param);
              });
              register("content", function (param) {
                     return paramValidator.val_content(param);
              });

              return make(
                     params,
                     {
                            id: ["id", "required"],
                            uid: ["uid", "required"],
                            title: ["title", "required", "min:1", "max:255"],
                            content: ["content", "required", "min:1", "max:1000"],
                     },
                     messages,
              );
       },
       DeleteMessage: function (params) {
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
