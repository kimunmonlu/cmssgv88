const { AppUserModel } = require("@Models/app/user/user.model");
const { DealerBalanceFluctModel } = require("@Models/dealer/balance/balance_fluct.model");

module.exports = {
       ListDealer: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              return RESP_DATA.SUCCESS({});
       },
       GetListBalanceFluct: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     DealerBalanceFluctModel.count({ where: match, distinct }), // Count query
                     DealerBalanceFluctModel.scope(assocScopes).findAll({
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
