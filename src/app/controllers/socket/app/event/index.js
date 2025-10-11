const FirstDeposit = require("./first_deposit");
const MilestoneDeposit = require("./milestone_deposit");
const RefundBonus = require("./refund_bonus");

module.exports = {
       onData: (socket, data) => {
              if (data?.first_deposit) FirstDeposit.onData(socket, data.first_deposit);
              if (data?.milestone_deposit) MilestoneDeposit.onData(socket, data.milestone_deposit);
              if (data?.refund_bonus) RefundBonus.onData(socket, data.refund_bonus);
       },
}
