const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Cms_Permission_Validate } = require("@Validations/cms/class.validate");
const paramValidator = new Cms_Permission_Validate();

module.exports = {
       ListHistory: function (params) {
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
       GameList: function (params) {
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
       GetDetail: function (params) {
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
       Create: function (params) {
              const messages = {
                     product_type: "Loại sản phẩm không hợp lệ.",
                     "product_type.required": "Loại sản phẩm không được để trống.",
                     product_code: "Mã sản phẩm không hợp lệ.",
                     "product_code.required": "Mã sản phẩm không được để trống.",
                     game_type: "Loại game không hợp lệ.",
                     "game_type.required": "Loại game không được để trống.",
                     game_code: "Mã game không hợp lệ.",
                     "game_code.required": "Mã game không được để trống.",
                     game_name: "Tên game không hợp lệ.",
                     game_currency: "Đơn vị tiền tệ không hợp lệ.",
                     "game_currency.required": "Đơn vị tiền tệ không được để trống.",
                     status: "Trạng thái không hợp lệ.",
                     game_icon: "Icon game không hợp lệ.",
                     game_trial_support: "Hỗ trợ thử không hợp lệ.",
                     is_hot: "Hot không hợp lệ.",
              };

              // register("product_type", function (param) {
              //        return paramValidator.val_product_type(param);
              // });
              // register("product_code", function (param) {
              //        return paramValidator.val_product_code(param);
              // });
              // register("game_type", function (param) {
              //        return paramValidator.val_game_type(param);
              // });
              // register("game_code", function (param) {
              //        return paramValidator.val_game_code(param);
              // });
              // register("game_name", function (param) {
              //        return paramValidator.val_game_name(param);
              // });
              // register("game_currency", function (param) {
              //        return paramValidator.val_game_currency(param);
              // });
              // register("game_trial_support", function (param) {
              //        return paramValidator.val_game_trial_support(param);
              // });
              // register("is_hot", function (param) {
              //        return paramValidator.val_is_hot(param);
              // });
              // register("status", function (param) {
              //        return paramValidator.val_status(param);
              // });

              return make(
                     params,
                     {
                            product_type: ["required"],
                            product_code: ["required"],
                            game_type: ["required"],
                            game_code: ["required"],
                            game_name: ["required"],
                            game_currency: ["required"],
                            status: ["required"],
                            game_icon: ["required"],
                            game_trial_support: ["required"],
                            is_hot: ["required"],
                     },
                     messages,
              );
       },
       Update: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
                     product_type: "Loại sản phẩm không hợp lệ.",
                     product_code: "Mã sản phẩm không hợp lệ.",
                     game_code: "Mã game không hợp lệ.",
                     game_name: "Tên game không hợp lệ.",
                     game_currency: "Đơn vị tiền tệ không hợp lệ.",
                     status: "Trạng thái không hợp lệ.",
                     game_icon: "Icon game không hợp lệ.",
                     game_trial_support: "Hỗ trợ thử không hợp lệ.",
                     is_hot: "Hot không hợp lệ.",
              };
              register("id", function (param) {
                     return paramValidator.val_id(param);
              });
              // register("product_type", function (param) {
              //        return paramValidator.val_product_type(param);
              // });
              // register("product_code", function (param) {
              //        return paramValidator.val_product_code(param);
              // });
              // register("game_code", function (param) {
              //        return paramValidator.val_game_code(param);
              // });
              // register("game_name", function (param) {
              //        return paramValidator.val_game_name(param);
              // });
              // register("game_currency", function (param) {
              //        return paramValidator.val_game_currency(param);
              // });
              // // register("game_trial_support", function (param) {
              // //        return paramValidator.val_game_trial_support(param);
              // // });
              // register("is_hot", function (param) {
              //        return paramValidator.val_is_hot(param);
              // });
              // register("status", function (param) {
              //        return paramValidator.val_status(param);
              // });

              return make(
                     params,
                     {
                            id: ["id"],
                            product_type: ["required"],
                            product_code: ["required"],
                            game_code: ["required"],
                            game_name: ["required"],
                            game_currency: ["required"],
                            status: ["required"],
                            game_icon: ["required"],
                            game_trial_support: ["required"],
                            is_hot: ["required"],
                     },
                     messages,
              );
       },
       Delete: function (params) {
              const messages = {
                     id: "ID không hợp lệ.",
              };

              register("id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(params, { id: ["id"] }, messages);
       },
};
