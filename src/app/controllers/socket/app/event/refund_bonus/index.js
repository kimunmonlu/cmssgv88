const EventService = require("@Services/event/event.service");

const get_data = async (socket) => {
       const data = await EventService.GetRefundBet(socket.UID);
       return socket.red(SOCKET_RESP_DATA(SOCKET_EVENT.EVENT, {
              refund_bonus: data,
       }));
}

module.exports = {
       onData: (socket, data) => {
              if (data?.get_data) get_data(socket);
       },
}
