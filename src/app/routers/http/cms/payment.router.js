const router = require("express").Router();
// // Middwares include here

router.use("/deposit", require("./payment/deposit"));
router.use("/withdraw", require("./payment/withdraw"));

module.exports = router;
