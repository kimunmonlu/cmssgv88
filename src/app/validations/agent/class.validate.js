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

class Auth_Validate extends Validate {}

class User_Validate extends Validate {
       val_file_image(param) {
              if (typeof param !== "object") return false;
              if (!Object.hasOwn(param, "mimetype")) return false;
              return true;
       }
}

class Game_Api_Validate extends Validate {
}


module.exports = {
       Auth_Validate,
       User_Validate,
       Game_Api_Validate,
};
