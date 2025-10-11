const { AppAnnouncementModel } = require("@Models/app/announcement/announcement.model");

module.exports = {
       GetListAnnouncement: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppAnnouncementModel.count({ where: match, distinct }), // Count query
                     AppAnnouncementModel.scope(assocScopes).findAll({
                            // Data query
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["id", sort]],
                            attributes,
                            distinct,
                     }),
              ]);

              return RESP_DATA.SUCCESS({
                     result: data,
                     page,
                     limit,
                     total,
              });
       },
       GetAnnouncementInfo: async function (id) {
              const announcement = await AppAnnouncementModel.findOne({
                     where: { id },
              });
              if (!announcement) return RESP_DATA.ERROR(404, "Thông báo không tồn tại!");

              return RESP_DATA.SUCCESS({
                     announcement: announcement,
              });
       },
       CreateAnnouncement: async function (admin, data) {
              const announcement = await AppAnnouncementModel.create({
                     admin_uid: admin.id,
                     admin_username: admin.username,
                     title: data.title,
                     content: data.content,
              });

              return RESP_DATA.SUCCESS({
                     announcement: announcement,
              });
       },
       UpdateAnnouncement: async function (admin, data) {
              const announcement = await AppAnnouncementModel.findOne({
                     where: { id: data.id },
              });
              if (!announcement)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AnnouncementNotFound,
                            TEXT_ENUM.ERROR_CODES.AnnouncementNotFound,
                     );

              await announcement.update({
                     title: data.title,
                     content: data.content,
              });

              return RESP_DATA.SUCCESS({
                     announcement: announcement,
              });
       },
       DeleteAnnouncement: async function (admin, data) {
              const announcement = await AppAnnouncementModel.findOne({
                     where: { id: data.id },
              });
              if (!announcement)
                     return RESP_DATA.ERROR(
                            CODE_ENUM.ERROR_CODES.AnnouncementNotFound,
                            TEXT_ENUM.ERROR_CODES.AnnouncementNotFound,
                     );

              await announcement.destroy({ force: true });

              return RESP_DATA.SUCCESS(null, "Xóa thông báo thành công!");
       },
};
