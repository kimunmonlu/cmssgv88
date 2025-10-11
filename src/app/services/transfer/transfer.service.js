const ActionLocker = require("@Utils/actionLocker");
const { AppUserTransferModel } = require("@Models/app/transfer/transfer.model");

module.exports = {
       GetTransferList: async (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) => {
              const [total, data] = await Promise.all([
                     AppUserTransferModel.count({ where: match, distinct }), // Count query
                     AppUserTransferModel.scope(assocScopes).findAll({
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
