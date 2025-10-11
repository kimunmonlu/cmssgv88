/*****
 * Copyright DayJs
 * Documentation: https://day.js.org/en/
 */

const config = require("@Configs/time");
const moment = require("moment-timezone"); // Import moment-timezone
moment.locale(config.locale); // Thiết lập locale
moment.tz.setDefault(config.timezone); // Thiết lập timezone mặc định
// Thiết lập tuần bắt đầu từ thứ Hai chứ không phải chủ nhật
moment.updateLocale(config.locale, {
  week: {
    dow: 1, // 0 = Chủ Nhật, 1 = Thứ Hai
  },
});

module.exports = moment;
