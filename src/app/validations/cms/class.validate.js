const moment = require("moment-timezone");
const { AppSettingModel } = require("@Models/setting/setting.model");
moment.tz.setDefault("Asia/Ho_Chi_Minh");

class Validate {
       val_token(param) {
              return true;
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
              return param.match(/^[A-Za-z0-9_]+$/);
       }
       val_phone(param) {
              return /^[\+]?(?:[(][0-9]{1,3}[)]|(?:84|0))[0-9]{7,10}$/im.test(param);
       }
       val_email(param) {
              return param.match(
                     /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/,
              );
       }
       val_amount(param) {
              if (!Number(param) >> 0) return false;
              return true;
       }
}

class Auth_Validate extends Validate {
       val_password(param) {
              return /^[A-Za-z0-9_]+$/.test(param);
       }
}

class App_User_Validate extends Validate {
       val_file_image(param) {
              if (typeof param !== "object") return false;
              if (!Object.hasOwn(param, "mimetype")) return false;
              return true;
       }
}

class App_Permission_Validate extends Validate {
       val_permission_allow(param) {
              if (!Array.isArray(param)) return false;
              for (const item in param) {
                     if (Object.hasOwn(item, "name")) return false;
                     if (Object.hasOwn(item, "name")) return false;
                     if (Object.hasOwn(item, "name")) return false;
              }
              return true;
       }
}

class Cms_Permission_Validate extends Validate {}

class Game_Xocdia_Validate extends Validate {
       val_room_code(param) {
              return /^[A-Za-z0-9_]+$/.test(param);
       }
}

class Payment_Validate extends Validate {
       val_bank_auto_create_transaction(param) {
              return true;
       }
}

class App_Setting_Validate extends Validate {
       val_key(param) {
              // maintenance_status false vì key này chứa dấu gạch dưới và chữ thường, nhưng regex /^[A-Za-z0-9_]+$/ vẫn cho phép.
              // Tuy nhiên, nếu key là "maintenance-status" (có dấu gạch ngang), sẽ trả về false vì regex không cho phép dấu "-".
              // Nếu bạn muốn cho phép dấu "-", hãy sửa regex thành /^[A-Za-z0-9_-]+$/
              return /^[A-Za-z0-9_]+$/.test(param);
       }
       val_value(param) {
              return true;
       }
       val_tag(param) {
              return Object.values(AppSettingModel.TAG_ENUM).includes(param);
       }
       val_type(param) {
              return Object.values(AppSettingModel.TYPE_ENUM).includes(param);
       }
}

class Cms_User_Validate extends Validate {
       val_username(param) {
              return /^[A-Za-z0-9_]+$/.test(param);
       }
       val_permission(param) {
              return /^[A-Za-z0-9_]+$/.test(param);
       }
       val_allow(param) {
              return typeof param === "boolean";
       }
}

class App_Transfer_Validate extends Validate {
       val_page(param) {
              return true;
       }
}

class App_Message_Validate extends Validate {
       val_title(param) {
              // Prevent XSS by checking for HTML/script tags and encoded entities
              if (/<[^>]*>|&[^;]+;/.test(param)) {
                     console.log();
                     return false;
              }
              return true;
       }
       val_content(param) {
              // Prevent XSS by checking for HTML/script tags and encoded entities
              if (/<[^>]*>|&[^;]+;/.test(param)) {
                     return false;
              }
              return true;
       }
}

class App_Announcement_Validate extends Validate {
       val_title(param) {
              // Prevent XSS by checking for HTML/script tags and encoded entities
              if (/<[^>]*>|&[^;]+;/.test(param)) {
                     console.log();
                     return false;
              }
              return true;
       }
       val_content(param) {
              // Prevent XSS by checking for HTML/script tags and encoded entities
              if (/<[^>]*>|&[^;]+;/.test(param)) {
                     return false;
              }
              return true;
       }
}

class Agent_User_Validate extends Validate {
       val_account_type(param) {
              return param.match(/^[A-Za-z0-9_]+$/);
       }
       val_decimal(param) {
              // Kiểm tra nếu giá trị là một số decimal hợp lệ (có thể có dấu "-" trước số)
              const decimalRegex = /^-?\d+(\.\d+)?$/;
              return decimalRegex.test(param);
       }
}

class Game_Api_Validate extends Validate {
       val_page(param) {
              return true;
       }
}

class Game_Sicbo_Validate extends Validate {
       val_page(param) {
              return true;
       }
}

module.exports = {
       Validate,
       Auth_Validate,
       App_User_Validate,
       App_Permission_Validate,
       Cms_Permission_Validate,
       Payment_Validate,
       App_Setting_Validate,
       Cms_User_Validate,
       App_Transfer_Validate,
       App_Message_Validate,
       App_Announcement_Validate,
       Agent_User_Validate,
       Game_Api_Validate,
       Game_Xocdia_Validate,
       Game_Sicbo_Validate,
};
