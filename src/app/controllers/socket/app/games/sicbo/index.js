const InfoRoom = require("./action/get_room_info");
const GetLogs = require("./action/get_logs");
const JoinGame = require("./action/join");
const RequestJoinGame = require("./action/request_join");
const LeaveGame = require("./action/leave");
const BetGame = require("./action/bet_game");
const RepeatBetGame = require("./action/repeat_bet_game");
const MeBetGame = require("./action/me_bet_game");
const CancelBetGame = require("./action/cancel_bet");
const UserGame = require("./action/user");
const TipDealer = require("./action/tip");
const ContractorGame = require("./action/contractor");
const ChatGame = require("./action/chat");
const TransferBalance = require("./action/transfer");
const GetHistoryBet = require("./action/get_history_bet");
const GetOtp = require("./action/get_otp");
const CheckTransfer = require("./action/check_transfer");

module.exports = {
       onData: (socket, data) => {
              if (void 0 != data.get_info_room) InfoRoom(socket, data.get_info_room);
              if (void 0 != data.get_logs) GetLogs(socket, data.get_logs);
              if (void 0 != data.join) JoinGame(socket, data.join);
              if (void 0 != data.request_join) RequestJoinGame(socket, data.request_join);
              if (void 0 != data.leave) LeaveGame(socket);
              if (void 0 != data.tip) TipDealer(socket, data.tip);
              if (void 0 != data.bet) BetGame(socket, data.bet);
              if (void 0 != data.repeat_bet) RepeatBetGame(socket, data.repeat_bet);
              if (void 0 != data.me_bet) MeBetGame(socket, data.me_bet);
              if (void 0 != data.cancel_bet) CancelBetGame(socket, data.cancel_bet);
              if (void 0 != data.user) UserGame(socket, data.user);
              if (void 0 != data.contractor) ContractorGame(socket, data.contractor);
              if (void 0 != data.chat) ChatGame(socket, data.chat);
              if (void 0 != data.transfer) TransferBalance(socket, data.transfer);
              if (void 0 != data.check_transfer) CheckTransfer(socket, data.check_transfer);
              if (void 0 != data.get_otp) GetOtp(socket, data.get_otp);
              if (void 0 != data.get_history_bet) GetHistoryBet(socket, data.get_history_bet);
              // if (void 0 != data.user)
              // if (data.event == SOCKET_EVENT.GAME) Game.onData(socket, data.data);
              // if (data.event == SOCKET_EVENT.USER) User.onData(socket, data.data);
       },
};
