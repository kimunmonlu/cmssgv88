const CircularJSON = require("circular-json");
const validator = require("validator");

const delay = (ms) => {
       return new Promise((resolve) => setTimeout(resolve, ms * 1000));
};

const nonAccentVietnamese = (str) => {
       str = str.replace(/A|Á|À|Ã|Ạ|Â|Ấ|Ầ|Ẫ|Ậ|Ă|Ắ|Ằ|Ẵ|Ặ/g, "A");
       str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
       str = str.replace(/E|É|È|Ẽ|Ẹ|Ê|Ế|Ề|Ễ|Ệ/, "E");
       str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
       str = str.replace(/I|Í|Ì|Ĩ|Ị/g, "I");
       str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
       str = str.replace(/O|Ó|Ò|Õ|Ọ|Ô|Ố|Ồ|Ỗ|Ộ|Ơ|Ớ|Ờ|Ỡ|Ợ/g, "O");
       str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
       str = str.replace(/U|Ú|Ù|Ũ|Ụ|Ư|Ứ|Ừ|Ữ|Ự/g, "U");
       str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
       str = str.replace(/Y|Ý|Ỳ|Ỹ|Ỵ/g, "Y");
       str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
       str = str.replace(/Đ/g, "D");
       str = str.replace(/đ/g, "d");
       // Some system encode vietnamese combining accent as individual utf-8 characters
       str = str.replace(/\u0300|\u0301|\u0303|\u0309|\u0323/g, ""); // Huyền sắc hỏi ngã nặng
       str = str.replace(/\u02C6|\u0306|\u031B/g, ""); // Â, Ê, Ă, Ơ, Ư
       return str;
};

const checkMissingKey = function (obj, key) {
       if (!obj.hasOwnProperty(key)) return true; // Thiếu key
       if (obj[key] === undefined || obj[key] === null || obj[key] === "") return true; // Thiếu giá trị
       return false; // Không thiếu key và giá trị
};

const cutEmail = function (email) {
       let data = email.split("@");
       let string = "";
       let start = "";
       if (data[0].length > 7) {
              start = data[0].slice(0, 6);
       } else {
              start = data[0].slice(0, data[0].length - 3);
       }
       return string.concat(start, "***@", data[1]);
};

const cutPhone = function (phone) {
       console.log(phone);
       let string = "";
       let start = phone.slice(0, 6);
       let end = phone.slice(phone.length - 2, phone.length);
       return string.concat(start, "****", end);
};

const validateEmail = function (t) {
       return /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/.test(
              t,
       );
};

const checkPhoneValid = function (phone) {
       return /^[\+]?(?:[(][0-9]{1,3}[)]|(?:84|0))[0-9]{7,10}$/im.test(phone);
};

const phoneCrack = function (phone) {
       let data = phone.match(/^[\+]?(?:[(][0-9]{1,3}[)]|(?:84|0))/im);
       if (data) {
              return {
                     region: data[0],
                     phone: phone.slice(data[0].length, phone.length),
              };
       }
       return data;
};

const checkPhoneZero = function (phone) {
       return /^[\+]?(?:[(][0-9]{1,3}[)]|(?:84|86|82|83|85|88|81|80|87|89|0))[0-9]{7,30}$/im.test(phone);
};

const nFormatter = function (t, e) {
       for (
              var i = [
                     {
                            value: 1e18,
                            symbol: "E",
                     },
                     {
                            value: 1e15,
                            symbol: "P",
                     },
                     {
                            value: 1e12,
                            symbol: "T",
                     },
                     {
                            value: 1e9,
                            symbol: "G",
                     },
                     {
                            value: 1e6,
                            symbol: "M",
                     },
                     {
                            value: 1e3,
                            symbol: "k",
                     },
              ],
              o = /\.0+$|(\.[0-9]*[1-9])0+$/,
              n = 0;
              n < i.length;
              n++
       )
              if (t >= i[n].value) return (t / i[n].value).toFixed(e).replace(o, "$1") + i[n].symbol;
       return t.toFixed(e).replace(o, "$1");
};

const anPhanTram = function (bet, so_nhan, ti_le, type = false) {
       // so_nhan: số nhân
       // ti_le: tỉ lệ thuế
       // type: Thuế tổng, thuế gốc
       let vV = bet * so_nhan;
       let vT = !!type ? vV : bet;
       return vV - Math.ceil((vT * ti_le) / 100);
};

function getFeeAmount(bet, percent) {
       // Tiền phí sẽ là tiền cược nhân với tỷ lệ phí
       let fee_amount = bet * (percent / 100);
       return fee_amount;
}

// tính a % của b = ?
const caculatePercent = {
       calPercentOfNumb: (a, b) => {
              return (a * b) / 100;
       },
       calNumbIsPercentOf: (a, b) => {
              return (a * 100) / b;
       },
};

// kiểm tra chuỗi chống
const isEmpty = function (str) {
       return !str || 0 === str.length;
};

// đổi số thành tiền
const numberWithCommas = function (number) {
       if (number) {
              let result = (number = parseInt(number)).toString().split(".");
              return (result[0] = result[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".")), result.join(".");
       }
       return "0";
};

// const abbreviateNumber = function (value) {
//     if (value < 1000) return value;
//     // Định nghĩa các hậu tố
//     const suffixes = ["", "K", "M", "B", "T"];
//     // Xác định bậc của số
//     const suffixNum = Math.floor(Math.log10(value) / 3);
//     // Chia giá trị cho 1000^suffixNum để rút gọn
//     const shortValue = value / Math.pow(1000, suffixNum);
//     // Giữ 2 chữ số thập phân, không làm tròn lên
//     const formattedValue = Math.floor(shortValue * 100) / 100;
//     // Ghép với hậu tố tương ứng
//     return `${formattedValue}${suffixes[suffixNum]}`;
// }

function abbreviateNumber(value) {
       if (value < 1000) return value;
       // Định nghĩa các hậu tố
       const suffixes = ["", "K", "M", "B", "T"];
       // Xác định bậc của số (dựa trên log10 để chia cho 1000^n)
       const suffixNum = Math.floor(Math.log10(value) / 3);
       // Chia giá trị cho 1000^suffixNum để rút gọn
       const shortValue = value / Math.pow(1000, suffixNum);
       // Làm tròn đến 3 chữ số thập phân cho các giá trị có hậu tố M và B
       let formattedValue;
       if (suffixes[suffixNum] === "K") {
              // Nếu là K, chỉ rút gọn đến hàng nghìn (1 chữ số sau dấu phẩy)
              formattedValue = shortValue.toFixed(0);
       } else if (suffixes[suffixNum] === "M" || suffixes[suffixNum] === "B") {
              // Nếu là M hoặc B, rút gọn đến hàng triệu (3 chữ số sau dấu phẩy)
              formattedValue = shortValue.toFixed(3);
              const parse = formattedValue.split(".");
              if (parse[1]) {
                     if (Number(parse[1]) == 0) formattedValue = shortValue.toFixed(0);
              }
       } else {
              // Các trường hợp khác, không làm tròn
              formattedValue = shortValue;
       }
       // Ghép với hậu tố tương ứng
       return `${formattedValue}${suffixes[suffixNum]}`;
}

// Lấy số từ chuỗi
const getOnlyNumberInString = function (t) {
       let e = t.match(/\d+/g);
       return e ? e.join("") : "";
};

// thêm số 0 trước dãy số (lấp đầy bằng số 0)
const numberPad = function (number, length) {
       // number: số
       // length: độ dài dãy số
       let str = "" + number;
       while (str.length < length) str = "0" + str;

       return str;
};

// trộn mảng
const shuffleArray = function (array) {
       try {
              let m = array.length,
                     t,
                     i;
              while (m) {
                     i = Math.floor(Math.random() * m--);
                     t = array[m];
                     array[m] = array[i];
                     array[i] = t;
              }
              return array;
       } catch (e) {
              console.log(e);
       }
};

// rút gọn tiền thành dạng 5K/ 1M, 1G,...
const _formatMoneyVND = (num, digits) => {
       const si = [
              { value: 1, symbol: "" },
              { value: 1e3, symbol: "K" },
              { value: 1e6, symbol: "M" },
              { value: 1e9, symbol: "G" },
              { value: 1e12, symbol: "T" },
              { value: 1e15, symbol: "P" },
              { value: 1e18, symbol: "E" },
       ];
       var rx = /\.0+$|(\.[0-9]*[1-9])0+$/;
       var i;
       for (i = si.length - 1; i > 0; i--) {
              if (num >= si[i].value) {
                     break;
              }
       }
       return (num / si[i].value).toFixed(digits).replace(rx, "$1") + si[i].symbol;
};

const roundDownToThousand = (amount) => {
       return Math.floor(amount / 1000) * 1000;
};

// lấy ra một số ngẫu nhiên trong khoảng
const getRandomInt = (min, max) => {
       min = Math.ceil(min);
       max = Math.floor(max);
       return Math.floor(Math.random() * (max - min + 1)) + min;
};

// Tính phần trăm của number trên thang 0 đến 10 rồi nhân với maxValue
const calculatePercentage = (number, maxValue) => {
       const percentage = (number / 10) * maxValue; // Tính phần trăm của number trên thang 0 đến 10 rồi nhân với maxValue
       return percentage;
};

// tạo một chuỗi random
const makeid = (length, type = "number") => {
       const charArr = ["abcdefghijklmnopqrstuvwxyz", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "0123456789", "-"];
       let result = "";
       let characters = "";
       // Sử dụng switch để xác định loại ký tự
       switch (type) {
              case "string":
                     characters = charArr[0];
                     break;
              case "string_number":
                     characters = charArr[0] + charArr[2];
                     break;
              case "string_uppercase":
                     characters = charArr[1];
                     break;
              case "string_number_uppercase":
                     characters = charArr[1] + charArr[2];
                     break;
              case "number":
                     characters = charArr[2];
                     break;
              default:
                     characters = charArr[0] + charArr[1] + charArr[2] + charArr[3];
                     break;
       }
       const charactersLength = characters.length;
       for (let i = 0; i < length; i++) result += characters.charAt(Math.floor(Math.random() * charactersLength));
       return result;
};

getUniqueID = function () {
       function s4() {
              return Math.floor((1 + Math.random()) * 0x10000)
                     .toString(16)
                     .substring(1);
       }
       return s4() + s4() + "-" + s4();
};

// tạo token có chứa ký tự -
const generateRandomKey = function (length) {
       for (; ;) {
              var result = "";
              var characters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-";
              var charactersLength = characters.length;
              for (var i = 0; i < length; i++) {
                     result += characters.charAt(Math.floor(Math.random() * charactersLength));
              }
              if (result.charAt(0) == "-") result = result.slice(1);
              if (result.charAt(result.length - 1) == "-") result = result.slice(0, -1);
              if (result.includes("-")) {
                     if (
                            result.includes("--") ||
                            result.includes("---") ||
                            result.includes("----") ||
                            result.includes("-----") ||
                            result.includes("------")
                     ) {
                            continue;
                     } else {
                            if (result.split("-").length - 1 < 2) {
                                   continue;
                            } else {
                                   return result;
                            }
                     }
              } else {
                     continue;
              }
       }
};

// mã hóa object
const encryptObject = (o, salt) => {
       o = JSON.stringify(o).split("");
       for (var i = 0, l = o.length; i < l; i++)
              if (o[i] == "{") o[i] = "}";
              else if (o[i] == "}") o[i] = "{";
       return Buffer.from(encodeURI(salt + o.join(""))).toString("base64");
};

// giải mã object
const decryptObject = (o, salt) => {
       o = Buffer.from(o, "base64").toString("ascii");
       o = decodeURI(o);
       if (salt && o.indexOf(salt) != 0) throw new Error("object cannot be decrypted");
       o = o.substring(salt.length).split("");
       for (var i = 0, l = o.length; i < l; i++)
              if (o[i] == "{") o[i] = "}";
              else if (o[i] == "}") o[i] = "{";
       return JSON.parse(o.join(""));
};

const objectToJson = (obj) => {
       return CircularJSON.stringify(obj);
};

// Hàm loại bỏ mã màu ANSI
function removeAnsiColors(str) {
       return str.replace(/\x1b\[[0-9;]*m/g, ""); // Loại bỏ mã màu ANSI
}

function squelizeExtractDateRange(timeObj) {
       const sym = Object.getOwnPropertySymbols(timeObj)[0];
       return timeObj[sym]; // [start, end]
}

function calculatePercentReached(current, milestone) {
       if (milestone === 0) return 0;
       return Math.min((current / milestone) * 100, 100);
}

module.exports = {
       validator,
       delay,
       nonAccentVietnamese,
       checkMissingKey,
       checkPhoneZero,
       anPhanTram,
       caculatePercent,
       isEmpty,
       numberWithCommas,
       abbreviateNumber,
       getOnlyNumberInString,
       numberPad,
       shuffleArray,
       validateEmail,
       checkPhoneValid,
       getFeeAmount,
       phoneCrack,
       nFormatter,
       getUniqueID,
       generateRandomKey,
       cutEmail,
       cutPhone,
       _formatMoneyVND,
       getRandomInt,
       makeid,
       encryptObject,
       decryptObject,
       objectToJson,
       calculatePercentage,
       removeAnsiColors,
       squelizeExtractDateRange,
       calculatePercentReached,
       roundDownToThousand,
       numberWithCommas,
       randomInteger: getRandomInt
};
