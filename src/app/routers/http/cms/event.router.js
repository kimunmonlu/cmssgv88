const router = require("express").Router();

/*****  HTTP ROUTERS   *****/
router.use("/first-deposit", require("./event/first_deposit.router"));
router.use("/milestone-deposit", require("./event/milestone_deposit.router"));

module.exports = router;
