const calcApiRefund = require("./handles/api");
const calcLotteryRefund = require("./handles/lottery");
const calcSportRefund = require("./handles/sport");
const calcSystemRefund = require("./handles/system");

const calcRefundBetByValidBet = async (scanTime, percentRefund) => {

       return await Promise.all([
              calcApiRefund(scanTime, percentRefund.game_api),
              calcLotteryRefund(scanTime, percentRefund.game_lottery),
              calcSportRefund(scanTime, percentRefund.game_sport),
              calcSystemRefund(scanTime, percentRefund.game_system),
       ]);

}


module.exports = {
       calcRefundBetByValidBet,
};