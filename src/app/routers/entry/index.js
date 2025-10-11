const router = require("express").Router();

/*****  App Entry Webhook Routers   *****/
router.use("/", require("@Routers/entry/app"));
router.use("/cms", require("@Routers/entry/cms"));

/*****  Telegram Webhook Routers   *****/
router.route("/telegram").post((req, res) => require("@Controllers/entry/telegram/telegram.controller")(req, res));

router.route("/payment-webhook")
       .get((req, res) => {
              console.log("SIEUTHIBANCA: PAYMENT CALLBACK GET: ", req.query);
              require("@Controllers/entry/payment/sieuthibanca.controller")(req, res);
       })
       .post((req, res) => {
              console.log("SIEUTHIBANCA: PAYMENT CALLBACK POST: ", req.body);
              res.send("ok");
       });

router.route("/payment-webhook/payspec/deposit")
       .post((req, res) => {
              console.log("PAYSPEC: PAYMENT CALLBACK POST: ", req.body);
              require("@Controllers/entry/payment/payspec.controller").Deposit(req, res);
       })
       .get((req, res) => {
              console.log("PAYSPEC: PAYMENT CALLBACK GET: ", req.query);
              res.send("ok");
       });

router.route("/payment-webhook/payspec/withdraw")
       .post((req, res) => {
              console.log("PAYSPEC: PAYMENT CALLBACK POST: ", req.body);
              require("@Controllers/entry/payment/payspec.controller").Withdraw(req, res);
       })
       .get((req, res) => {
              console.log("PAYSPEC: PAYMENT CALLBACK GET: ", req.query);
              res.send("ok");
       });

router.route("/payment-webhook/payos")
       .post((req, res) => {
              console.log("PAYOS: PAYMENT WEBHOOK POST: ", req.body);
              require("@Controllers/entry/payment/payos.controller").webhook(req, res);
       })
       .get((req, res) => {
              console.log("PAYOS: PAYMENT WEBHOOK GET: ", req.query);
              res.send("PayOS webhook endpoint is working");
       });

/*****  Game API Routers   *****/
// Link set = ${host_url}/entry/game-api
router.use("/game-api/v1/api/seamless", require("@Routers/entry/game_api"));

module.exports = router;
