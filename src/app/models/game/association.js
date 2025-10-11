// const { DealerUserModel } = require("../dealer/user/user.model");
// // const { AppUserModel } = require("../app/user/user.model");

// GameXocdiaRoom
const { GameXocdiaRoom } = require("./xocdia/xocdia_room.model");
const { GameXocdiaDealerRoomModel } = require("./xocdia/dealer_room.model");
const { GameXocdiaOwnerRoomModel } = require("./xocdia/owner_room.model");
const { GameXocdiaContractorRoomModel } = require("./xocdia/contractor_room.model");
const { GameXocdiaUserModel } = require("./xocdia/xocdia_user.model");
const { GameXocdiaSessionModel } = require("./xocdia/xocdia_session.model");
const { GameXocdiaRatioConfigModel } = require("./xocdia/xocdia_ratio_config.model");
const { GameXocdiaPrivateRoomUserModel } = require("./xocdia/xocdia_private_room_user.model");
const { GameXocdiaContractorRegisterModel } = require("./xocdia/xocdia_contractor_register.model");
const { GameXocdiaChatModel } = require("./xocdia/xocdia_chat.model");
const { GameXocdiaContractorBetOrderModel } = require("./xocdia/xocdia_contractor_bet_order.model");
const { GameXocdiaUserTipModel } = require("./xocdia/xocdia_user_tips.model");
const { GameXocdiaBalanceFluctModel } = require("./xocdia/xocdia_balance_fluct.model");

//Game Xocdia
GameXocdiaRoom;
GameXocdiaDealerRoomModel;
GameXocdiaOwnerRoomModel;
GameXocdiaContractorRoomModel;
GameXocdiaUserModel;
GameXocdiaSessionModel;
GameXocdiaRatioConfigModel;
GameXocdiaPrivateRoomUserModel;
GameXocdiaContractorRegisterModel;
GameXocdiaChatModel;
GameXocdiaContractorBetOrderModel;
GameXocdiaUserTipModel;
GameXocdiaBalanceFluctModel;

// GameSicboRoom
const { GameSicboRoom } = require("./sicbo/sicbo_room.model");
const { GameSicboBetOrderModel } = require("./sicbo/sicbo_bet_order.model");
const { GameSicboDealerRoomModel } = require("./sicbo/sicbo_dealer_room.model");
const { GameSicboContractorRoomModel } = require("./sicbo/sicbo_contractor_room.model");
const { GameSicboContractorRegisterModel } = require("./sicbo/sicbo_contractor_register.model");
const { GameSicboContractorBetOrderModel } = require("./sicbo/sicbo_contractor_bet_order.model");
const { GameSicboUserTipModel } = require("./sicbo/sicbo_user_tips.model");
const { GameSicboChatModel } = require("./sicbo/sicbo_chat.model");
const { GameSicboSessionModel } = require("./sicbo/sicbo_session.model");
const { GameSicboRatioConfigModel } = require("./sicbo/sicbo_ratio_config.model");
const { GameSicboBalanceFluctModel } = require("./sicbo/sicbo_balance_fluct.model");

GameSicboRoom;
GameSicboBetOrderModel;
GameSicboDealerRoomModel;
GameSicboContractorRoomModel;
GameSicboContractorRegisterModel;
GameSicboContractorBetOrderModel;
GameSicboUserTipModel;
GameSicboChatModel;
GameSicboSessionModel;
GameSicboRatioConfigModel;
GameSicboBalanceFluctModel;


// GameXocdiaRoom.belongsTo(DealerUserModel, {
//     as: "dealer_info",
//     foreignKey: "dealer_uid"
// });

// DealerUserModel.hasOne(GameXocdiaRoom, {
//     as: "dealer_public_room",
//     foreignKey: "dealer_uid"
// });

// GameXocdiaRoom.belongsTo(AppUserModel, {
//     as: "owner_info",
//     foreignKey: "owner_uid"
// });

// AppUserModel.hasOne(GameXocdiaRoom, {
//     as: "owner_public_room",
//     foreignKey: "owner_uid"
// });

// DealerJoinGameModel.belongsTo(GameXocdiaRoom, {
//     as: "owner_info",
//     foreignKey: "owner_uid"
// });

// GameXocdiaRoom.hasOne(GameXocdiaRoom, {
//     as: "owner_public_room",
//     foreignKey: "owner_uid"
// });
