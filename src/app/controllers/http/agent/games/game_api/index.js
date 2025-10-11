const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const GameApiValidator = require("@Validations/agent/games/game_api.validate");
const GameApiService = require("@Services/http/agent/games/game_api.service");

module.exports = {
       ListHistory: async (req, res) => {
              try {
                     const validator = GameApiValidator.ListHistory(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );

                     let match = {};

                     match.uid = {
                            [Op.in]: req.ref_users.map((user) => user.id),
                     };

                     let assocScopes = [
                            // "withDealerInfo"
                     ];
                     let distinct = false;

                     // filter query key and add to filter object
                     // for (var key in req.query) (Object.prototype.hasOwnProperty.call(AppUserEnties, key)) ? match[key] = req.query[key] : null;

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     const format = "DD-MM-YYYY";
                     const from = req.query.from ? req.query.from : OS_TIME().subtract(10, "y").format(format);
                     const to = req.query.to ? req.query.to : OS_TIME().format(format);
                     match.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, format).startOf("days").format(),
                                   OS_TIME(to, format).endOf("days").format(),
                            ],
                     };

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.username) match.username = req.query.username;
                     if (!!req.query.product_type) match.product_type = req.query.product_type;
                     if (!!req.query.game_type) match.game_type = req.query.game_type;
                     if (!!req.query.game_code) match.game_code = req.query.game_code;
                     if (!!req.query.wager_code) match.wager_code = req.query.wager_code;
                     if (!!req.query.wager_status) match.wager_status = req.query.wager_status;

                     const data = await GameApiService.ListHistory(page, limit, sort, match, assocScopes, distinct, {
                            exclude: ["deletedAt", "payload"],
                            // include: []
                     });
                     return res.status(200).json(data);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       },
};
