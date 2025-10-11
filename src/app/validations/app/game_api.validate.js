const { make, register, Password, setTranslationObject } = require("simple-body-validator");
const { GameApi_Validate } = require("@Validations/app/class.validate");
const paramValidator = new GameApi_Validate();

module.exports = {
       GameList: function (params) {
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
       GetFavoriteList: function (params) {
              const messages = {
                     product_type: "Loại sản phẩm không hợp lệ.",
                     "product_type.required": "Loại sản phẩm không được để trống.",
              };

              register("product_type", function (param) {
                     return paramValidator.val_product_type(param);
              });

              return make(
                     params,
                     {
                            product_type: ["required", "product_type"],
                     },
                     messages,
              );
       },
       AddToFavorite: function (params) {
              const messages = {
                     game_code: "Mã game không hợp lệ.",
                     "game_code.required": "Mã game không được để trống.",
                     product_type: "Loại sản phẩm không hợp lệ.",
                     "product_type.required": "Loại sản phẩm không được để trống.",
              };

              register("game_code", function (param) {
                     return paramValidator.val_game_code(param);
              });
              register("product_type", function (param) {
                     return paramValidator.val_product_type(param);
              });

              return make(
                     params,
                     {
                            game_code: ["required", "game_code"],
                            product_type: ["required", "product_type"],
                     },
                     messages,
              );
       },
       RemoveFavorite: function (params) {
              const messages = {
                     game_code: "Mã game không hợp lệ.",
                     "game_code.required": "Mã game không được để trống.",
                     product_type: "Loại sản phẩm không hợp lệ.",
                     "product_type.required": "Loại sản phẩm không được để trống.",
              };

              register("game_code", function (param) {
                     return paramValidator.val_game_code(param);
              });
              register("product_type", function (param) {
                     return paramValidator.val_product_type(param);
              });
              return make(
                     params,
                     {
                            game_code: ["required", "game_code"],
                            product_type: ["required", "product_type"],
                     },
                     messages,
              );
       },
       LaunchGame: function (params) {
              const messages = {
                     game_code: "Mã game không hợp lệ.",
                     "game_code.required": "Mã game không được để trống.",
                     product_type: "Loại sản phẩm không hợp lệ.",
                     "product_type.required": "Loại sản phẩm không được để trống.",
              };

              register("product_type", function (param) {
                     return paramValidator.val_product_type(param);
              });
              register("game_code", function (param) {
                     return paramValidator.val_game_code(param);
              });

              return make(
                     params,
                     {
                            product_type: ["required", "product_type"],
                            game_code: ["required", "game_code"],
                     },
                     messages,
              );
       },
};
