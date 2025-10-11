const DepositController = require("./sieuthibanca/deposit.controller");
const WithdrawController = require("./sieuthibanca/withdraw.controller");

module.exports = (req, res) => {
       console.log(req.query);
       // const { type, bank_trans_id, momo_trans_id, usdt_trans_id } = req.query;
       const data = req.query;

       // deposit
       if (!void 0 !== data.type) {
              if (void 0 !== data.bank_trans_id) {
                     DepositController.Bank(req, res);
              }
              if (void 0 !== data.momo_trans_id) {
                     DepositController.Momo(req, res);
              }
              if (void 0 !== data.usdt_trans_id) {
                     DepositController.Usdt(req, res);
              }
              if (void 0 !== data.bankout) {
                     WithdrawController.BankAndMomo(req, res);
              }
              if (void 0 !== data.momoout) {
                     WithdrawController.BankAndMomo(req, res);
              }
       } else {
              // cashout
       }
};
