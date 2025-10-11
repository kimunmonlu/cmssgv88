require("module-alias/register");

require("@Loaders/db.connection");

const { AppUserTipModel } = require("@Models/app/tip/tip.model");
const { GameXocdiaSessionModel } = require("@Models/game/xocdia/xocdia_session.model");
const GameConstant = require("@Utils/contanst/game");

async function fixMissingTipDealer() {
       const sessions = await GameXocdiaSessionModel.findAll({});

       for (const session of sessions) {
              const tips = await AppUserTipModel.findAll({
                     where: {
                            game_name: GameConstant.GAME_NAME.XOCDIA,
                            room_code: session.room_code,
                            session: session.session,
                     },
              });
              if (tips.length > 0) {
                     const totalTip = tips.reduce((acc, tip) => acc + tip.amount, 0);
                     // await GameXocdiaSessionModel.update({ total_dealer_tip: totalTip }, { id: session.id });
                     session.total_dealer_tip = totalTip;
                     await session.save();

                     console.log(`Update: ${session.room_code} - ${session.session} - ${totalTip}`);
              }
       }

       console.log("SUCCESS!");

       // const findUserTipSession  = await AppUserTipModel.findAll({
       //     where: {
       //         game_name: GameConstant.GAME_NAME.XOCDIA,
       //         session_id: null
       //     }
       // });

       // console.log(findUserTipSession);

       // const sessions = await GameXocdiaSessionModel.findAll();
       // for (const session of sessions) {
       //     const tips = await AppUserTipModel.findAll({ where: { session_id: session.id } });
       //     if (tips.length > 0) {
       //         const totalTip = tips.reduce((acc, tip) => acc + tip.amount, 0);
       //         await GameXocdiaSessionModel.update({ total_dealer_tip: totalTip }, { where: { id: session.id } });
       //     }
       // }
}

fixMissingTipDealer();
