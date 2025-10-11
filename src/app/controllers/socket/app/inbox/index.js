const { AppUserInboxModel } = require("@Models/app/inbox/inbox.model");
const { AppAnnouncementModel } = require("@Models/app/announcement/announcement.model");

const TYPE_ENUM = {
       news: "NOTIFY",
       inbox: "MESSAGE",
};

const CheckNewInbox = async (socket, data) => {
       const inboxCount = await AppUserInboxModel.count({
              where: { to_uid: socket.UID, seen: false },
              distinct: true,
       });
       return socket.red(SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, { new_inbox: inboxCount }));
};

const GetListInbox = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "type")) return;
       if (UTIL.checkMissingKey(data, "limit")) return;
       const limit = data.limit >> 0;
       if (!TYPE_ENUM[data.type]) return;

       const cacheAction = {
              key: `app:user:inbox:get_list:${data.type}:${socket.UID}`,
              time: 60,
       };

       // const checkRedis = await REDIS.get(cacheAction.key);
       // if (checkRedis) return socket.red(SOCKET_RESP_DATA(
       //     SOCKET_EVENT.INBOX, {
       //     get_list: checkRedis,
       // }));

       // thông báo
       if (TYPE_ENUM[data.type] == "NOTIFY") {
              const list = await AppAnnouncementModel.findAll({
                     distinct: true,
                     order: [["createdAt", "DESC"]],
                     limit: limit,
              });

              REDIS.setex(cacheAction.key, cacheAction.time, list);

              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, {
                            get_list: list,
                     }),
              );
       }

       // tin nhắn
       if (TYPE_ENUM[data.type] == "MESSAGE") {
              let match = {};
              match.type = AppUserInboxModel.TYPE_ENUM[TYPE_ENUM[data.type]];
              match.to_uid = socket.UID;

              const list = await AppUserInboxModel.findAll({
                     where: match,
                     limit: limit,
                     order: [["createdAt", "DESC"]],
              });

              // cache
              REDIS.setex(cacheAction.key, cacheAction.time, list);

              return socket.red(
                     SOCKET_RESP_DATA(SOCKET_EVENT.INBOX, {
                            get_list: list,
                     }),
              );
       }
};

const ViewInbox = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "id")) return;
       const id = data.id >> 0;
       const inbox = await AppUserInboxModel.findByPk(id);
       if (!inbox) return;
       inbox.seen = true;
       inbox.save();
};

const RemoveInbox = async (socket, data) => {
       if (UTIL.checkMissingKey(data, "id")) return;
       const id = data.id >> 0;
       AppUserInboxModel.destroy({
              where: { id, to_uid: socket.UID },
              force: true,
       });
};

module.exports = {
       onData: (socket, data) => {
              if (void 0 !== data.check_new) CheckNewInbox(socket);
              if (void 0 !== data.get_list) GetListInbox(socket, data.get_list);
              if (void 0 !== data.view) ViewInbox(socket, data.view);
              if (void 0 !== data.remove) RemoveInbox(socket, data.remove);
       },
};
