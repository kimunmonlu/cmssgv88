const calcApiRefund = require("./handles/api");
const calcLotteryRefund = require("./handles/lottery");
const calcSportRefund = require("./handles/sport");
const calcSystemRefund = require("./handles/system");

const calcRefundBetByValidBet = async (scanTime, percentRefund, REFERRAL_ARRAY) => {

       return await Promise.all([
              calcApiRefund(scanTime, percentRefund.game_api, REFERRAL_ARRAY),
              calcLotteryRefund(scanTime, percentRefund.game_lottery, REFERRAL_ARRAY),
              calcSportRefund(scanTime, percentRefund.game_sport, REFERRAL_ARRAY),
              calcSystemRefund(scanTime, percentRefund.game_system, REFERRAL_ARRAY),
       ]);

}


module.exports = {
       calcRefundBetByValidBet,
};