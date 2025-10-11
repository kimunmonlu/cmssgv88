const router = require("express").Router();

/*****  HTTP ROUTERS   *****/
// App Router
router.use("/", require("@Routers/http/app"));
// Cms Router
router.use("/cms", require("@Routers/http/cms"));
// Agent Router
router.use("/agent", require("@Routers/http/agent"));

module.exports = router;
