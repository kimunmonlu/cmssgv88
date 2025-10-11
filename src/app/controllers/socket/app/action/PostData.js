const Game = require("../games");
const User = require("../user");
const Inbox = require("../inbox");
const Transfer = require("../transfer");
const GameTransfer = require("../game_transfer");
const Security = require("../security");
const HistoryBet = require("../history_bet");
const Event = require("../event");

module.exports = {
       onData: (socket, data) => {
              if (data.event === SOCKET_EVENT.GAME) Game.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.USER) User.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.SECURITY) Security.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.INBOX) Inbox.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.TRANSFER) Transfer.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.GAME_TRANSFER) GameTransfer.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.HISTORY_BET) HistoryBet.onData(socket, data.data);
              if (data.event === SOCKET_EVENT.EVENT) Event.onData(socket, data.data);
       },
};
