const router = require("express").Router();

/*****  HTTP ROUTERS   *****/
// Xocdia Router
router.use("/xocdia", require("./game/xocdia.router"));
// Sicbo Router
router.use("/sicbo", require("./game/sicbo.router"));

router.use("/game_api", require("./game/game_api.router"));

module.exports = router;
