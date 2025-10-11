const { GameXocdiaBetOrderModel } = require("@Models/game/xocdia/xocdia_bet_order.model");

module.exports = {
       ImportBetOrder: async (room_code, session, listBet) => {
              if (listBet.length <= 0) return;

              const importList = [];
              listBet.forEach((betOrder) => {
                     const betImport = {};
                     betImport.room_code = room_code;
                     betImport.session = session;
                     betImport.is_bot = betOrder.is_bot;
                     betImport.uid = betOrder.id;
                     betImport.username = betOrder.username;
                     betImport.bet_door = betOrder.door;
                     betImport[betOrder.door] = betOrder.amount;
                     betImport.total_bet = betOrder.bet_amount ?? betOrder.amount + (betOrder.refurn ?? 0);
                     betImport.total_refurn = betOrder.refurn || 0;

                     importList.push(betImport);
              });
              return await GameXocdiaBetOrderModel.bulkCreate(importList, {
                     ignoreDuplicates: true,
              });
       },
};
