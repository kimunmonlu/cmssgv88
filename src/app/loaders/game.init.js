module.exports = function (ws, app) {
       // Xóc Đĩa
       require("../games/xocdia")(ws, app);
       // Sicbo
       require("../games/sicbo")(ws, app);
};
