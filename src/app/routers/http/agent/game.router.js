const router = require("express").Router();

/*****  HTTP ROUTERS   *****/
// Xocdia Router
router.use("/xocdia", require("./game/xocdia.router"));
// // Taixiu Router
// router.use("/taixiu", require("./game/taixiu.router"));

router.use("/game_api", require("./game/game_api.router"));

module.exports = router;
