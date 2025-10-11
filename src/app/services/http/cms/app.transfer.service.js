const { AppUserTransferModel } = require("@Models/app/transfer/transfer.model");

module.exports = {
       GetListTransfer: async function (
              page = 1,
              limit = 10,
              sort = "DESC",
              match = {},
              assocScopes = [],
              distinct = false,
              attributes,
       ) {
              const [total, data] = await Promise.all([
                     AppUserTransferModel.count({ where: match, distinct }), // Count query
                     AppUserTransferModel.findAll({
                            where: match,
                            offset: (page - 1) * limit,
                            limit,
                            order: [["createdAt", sort]],
                            attributes,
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
