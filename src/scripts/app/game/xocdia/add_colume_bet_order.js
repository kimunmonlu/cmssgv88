require("module-alias/register");

require("@Loaders/db.connection");

const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");
const { GameXocdiaContractorBetOrderModel } = require("@Models/game/xocdia/xocdia_contractor_bet_order.model");
const XOCDIA_ENUM = require("@Utils/contanst/game/xocdia");

async function addColumeBetOrder() {
       const betOrders = await GameXocdiaBetOrderModel.findAll();
       const contractorBetOrders = await GameXocdiaContractorBetOrderModel.findAll();

       for (const betOrder of betOrders) {
              if (betOrder.total_win > 0) {
                     if (
                            betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.RED3 ||
                            betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.RED4 ||
                            betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.WHITE3 ||
                            betOrder.bet_door == XOCDIA_ENUM.DOOR_ENUM.WHITE4
                     ) {
                            betOrder.total_win_real = betOrder.total_win - betOrder.total_bet;
                            await betOrder.save();
                            console.log(`Update betOrder: ${betOrder.id}`);
                     } else {
                            let totalBet = betOrder[betOrder.bet_door];
                            betOrder.total_win_real = betOrder.total_win - totalBet;
                            await betOrder.save();
                            console.log(`Update betOrder: ${betOrder.id}`);
                     }
                     await betOrder.save();
              }
       }
       console.log("SUCCESS!");
}

addColumeBetOrder();
