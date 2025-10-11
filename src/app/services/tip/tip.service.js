const ActionLocker = require("@Utils/actionLocker");
const { AppUserTipModel } = require("@Models/app/tip/tip.model");

module.exports = {
       GetTipList: async (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     AppUserTipModel.count({ where: match, distinct }), // Count query
                     AppUserTipModel.scope(assocScopes).findAll({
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
};
