const DepositController = require("./payspec/deposit.controller");
const WithdrawController = require("./payspec/withdraw.controller");

module.exports = {
       Deposit: (req, res) => {
              DepositController.Bank(req, res);
       },
       Withdraw: (req, res) => {
              WithdrawController.Bank(req, res);
       },
};
