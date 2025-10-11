const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { Cms_Permission_Validate } = require("@Validations/cms/class.validate");
const paramValidator = new Cms_Permission_Validate();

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
       SetRoomDealer: function (params) {
              const messages = {
                     action: "Hành động không được chứa ký tự đặc biệt.",
                     "action.required": "Hành động không được để trống.",
                     "action.min": "Hành động phải chứa ít nhất 5 ký tự.",
                     "action.max": "Hành động phải chứa tối đa 20 ký tự.",
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
                     dealer_id: "ID người chia bài không hợp lệ.",
                     "dealer_id.required": "ID người chia bài không được để trống.",
              };

              register("action", function (param) {
                     return paramValidator.val_username(param);
              });
              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });
              register("dealer_id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            action: ["required", "room_code", "min:5", "max:20"],
                            room_code: ["required", "room_code", "min:3", "max:20"],
                            dealer_id: ["required", "dealer_id"],
                     },
                     messages,
              );
       },
       SetRoomOwner: function (params) {
              const messages = {
                     action: "Hành động không được chứa ký tự đặc biệt.",
                     "action.required": "Hành động không được để trống.",
                     "action.min": "Hành động phải chứa ít nhất 5 ký tự.",
                     "action.max": "Hành động phải chứa tối đa 20 ký tự.",
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
                     owner_id: "ID chủ phòng không hợp lệ.",
                     "owner_id.required": "ID chủ phòng không được để trống.",
              };

              register("action", function (param) {
                     return paramValidator.val_username(param);
              });
              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });
              register("owner_id", function (param) {
                     return paramValidator.val_id(param);
              });

              return make(
                     params,
                     {
                            action: ["required", "room_code", "min:5", "max:20"],
                            room_code: ["required", "room_code", "min:3", "max:20"],
                            owner_id: ["required", "owner_id"],
                     },
                     messages,
              );
       },
       SetRoomOwnerBalance: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
       GetRoomUser: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
       ResetSession: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
       SetRoomOpen: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
       SetRoomClose: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
       GetListContractorRegister: function (params) {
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
                     room_code: "Mã phòng không hợp lệ.",
                     uid: "UID không hợp lệ.",
                     username: "Username không hợp lệ.",
                     status: "Trạng thái không hợp lệ.",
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
              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });
              register("uid", function (param) {
                     return paramValidator.val_id(param);
              });
              register("username", function (param) {
                     return paramValidator.val_username(param);
              });
              register("status", function (param) {
                     return paramValidator.val_status(param);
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
                            room_code: ["room_code"],
                            uid: ["uid"],
                            username: ["username"],
                            status: ["status"],
                     },
                     messages,
              );
       },
       CancelSession: function (params) {
              const messages = {
                     room_code: "Mã phòng không được chứa ký tự đặc biệt.",
                     "room_code.required": "Mã phòng không được để trống.",
                     "room_code.min": "Mã phòng phải chứa ít nhất 3 ký tự.",
                     "room_code.max": "Mã phòng phải chứa tối đa 20 ký tự.",
              };

              register("room_code", function (param) {
                     return paramValidator.val_username(param);
              });

              return make(
                     params,
                     {
                            room_code: ["required", "room_code", "min:3", "max:20"],
                     },
                     messages,
              );
       },
};
