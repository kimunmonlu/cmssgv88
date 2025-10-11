const moment = require("moment-timezone");
moment.tz.setDefault("Asia/Ho_Chi_Minh");

class Validate {
       val_token(param) {
              return;
       }
       val_id(param) {
              if (!param || 0 === param.length) return false;
              if (!Number(param) >> 0) return false;
              return true;
       }
       val_page(param) {
              if (!param || 0 === param.length) return false;
              if (!Number(param) >> 0) return false;
              return true;
       }
       val_limit(param) {
              if (!param || 0 === param.length) return false;
              if (!Number(param) >> 0) return false;
              return true;
       }
       val_sort(param) {
              return param.toUpperCase() == "ASC" || param.toUpperCase() == "DESC" ? true : false;
       }
       val_from(param) {
              return moment(param, "DD-MM-YYYY", true).isValid();
       }
       val_to(param) {
              return moment(param, "DD-MM-YYYY", true).isValid();
       }
       val_account_type(param) {
              return param.match(/^[A-Za-z0-9_]+$/);
       }
       val_name(param) {
              // return param.match(/^([a-zA-Z]{2,}\s[a-zA-Z]{1,}'?-?[a-zA-Z]{2,}\s?([a-zA-Z]{1,})?)/)
              return true;
       }
       val_username(param) {
              if (!param) return false;
              if (param.length > 30) return false;
              const firstChar = param.slice(0, 1);
              if ("0123456789".indexOf(firstChar) !== -1) return false;
              return param.match(/^[A-Za-z0-9]+$/);
       }
       val_phone(param) {
              return /^[\+]?(?:[(][0-9]{1,3}[)]|(?:84|0))[0-9]{7,10}$/im.test(param);
       }
       val_email(param) {
              return param.match(
                     /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
              );
       }
}

class Auth_Validate extends Validate { }

class User_Validate extends Validate {
       val_file_image(param) {
              if (typeof param !== "object") return false;
              if (!Object.hasOwn(param, "mimetype")) return false;
              return true;
       }
}
class Payment_Validate extends Validate {
       val_bank_auto_create_transaction(param) {
              return true;
       }
}

class Transfer_Validate extends Validate { }

class Tip_Validate extends Validate { }

class GameApi_Validate extends Validate {
       val_product_type(param) {
              if (!param) return false;
              return String(param).match(/^[0-9]+$/);
       }
       val_game_code(param) {
              if (!param) return false;
              return String(param).match(/^[A-Za-z0-9-_]+$/);
       }
}

class GameTransfer_Validate extends Validate {
       val_product_type(param) {
              if (!param) return false;
              return String(param).match(/^[0-9]+$/);
       }
       val_amount(param) {
              if (!param) return false;
              const amount = Number(param);
              if (isNaN(amount)) return false;
              if (amount <= 0) return false;
              if (amount < 1000) return false; // Minimum 1000
              return true;
       }
       val_reference_no(param) {
              if (!param) return true; // Optional field
              return String(param).match(/^[A-Za-z0-9_-]+$/);
       }
       val_transfer_type(param) {
              if (!param) return false;
              const transferType = Number(param);
              return transferType === 1 || transferType === 2; // 1 = to game, 2 = from game
       }
}

class Setting_Validate extends Validate {
       val_key(param) {
              return /^[A-Za-z0-9_]+$/.test(param);
       }
       val_value(param) {
              return true;
       }
}

module.exports = {
       Auth_Validate,
       User_Validate,
       Payment_Validate,
       Transfer_Validate,
       Tip_Validate,
       GameApi_Validate,
       GameTransfer_Validate,
       Setting_Validate,
};
