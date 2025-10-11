const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const GameApiValidator = require("@Validations/cms/games/game_api.validate");
const GameApiService = require("@Services/http/cms/games/game_api.service");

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
                     const formatFromTo = "DD-MM-YYYY";
                     const formatDateStartEnd = "YYYY-MM-DD";
                     let from = req.query.from;
                     let to = req.query.to;
                     if (!from && !to && req.query.dateStart && req.query.dateEnd) {
                            from = OS_TIME(req.query.dateStart, formatDateStartEnd).format(formatFromTo);
                            to = OS_TIME(req.query.dateEnd, formatDateStartEnd).format(formatFromTo);
                     }
                     from = from ? from : OS_TIME().subtract(10, "y").format(formatFromTo);
                     to = to ? to : OS_TIME().format(formatFromTo);

                     match.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, formatFromTo).startOf("days").format(),
                                   OS_TIME(to, formatFromTo).endOf("days").format(),
                            ],
                     };

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.username) match.username = req.query.username;
                     if (!!req.query.product_type) match.product_type = req.query.product_type;
                     if (!!req.query.game_type) match.game_type = req.query.game_type;
                     if (!!req.query.game_code) match.game_code = req.query.game_code;
                     if (!!req.query.wager_code) match.wager_code = req.query.wager_code;
                     if (!!req.query.wager_status) match.wager_status = req.query.wager_status;
                     if (!!req.query.action) match.action = req.query.action;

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
       GameList: async (req, res) => {
              try {
                     const validator = GameApiValidator.GameList(req.query);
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
                     let assocScopes = [];
                     let distinct = false;
                     let attributes = {};

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     // const formatFromTo = "DD-MM-YYYY";
                     // const formatDateStartEnd = "YYYY-MM-DD";
                     // let from = req.query.from;
                     // let to = req.query.to;
                     // if (!from && !to && req.query.dateStart && req.query.dateEnd) {
                     //        from = OS_TIME(req.query.dateStart, formatDateStartEnd).format(formatFromTo);
                     //        to = OS_TIME(req.query.dateEnd, formatDateStartEnd).format(formatFromTo);
                     // }
                     // from = from ? from : OS_TIME().subtract(10, "y").format(formatFromTo);
                     // to = to ? to : OS_TIME().format(formatFromTo);

                     // match.createdAt = {
                     //        [Op.between]: [
                     //               OS_TIME(from, formatFromTo).startOf("days").format(),
                     //               OS_TIME(to, formatFromTo).endOf("days").format(),
                     //        ],
                     // };

                     if (!!req.query.id) match.id = req.query.id;
                     if (req.query.is_mainternance !== undefined) match.is_mainternance = req.query.is_mainternance === "true" || req.query.is_mainternance === true;
                     if (!!req.query.product_type) match.product_type = req.query.product_type;
                     if (!!req.query.product_code) match.product_code = { [Op.like]: `%${req.query.product_code}%` };
                     if (!!req.query.game_code) match.game_code = { [Op.like]: `%${req.query.game_code}%` };
                     if (!!req.query.game_name) match.game_name = { [Op.like]: `%${req.query.game_name}%` };
                     if (!!req.query.game_type) match.game_type = req.query.game_type;
                     if (!!req.query.game_currency) match.game_currency = req.query.game_currency;
                     if (!!req.query.status) match.status = req.query.status;
                     if (!!req.query.game_icon) match.game_icon = { [Op.like]: `%${req.query.game_icon}%` };
                     if (!!req.query.game_trial_support) match.game_trial_support = req.query.game_trial_support;
                     if (!!req.query.is_hot) match.is_hot = { [Op.like]: `%${req.query.is_hot}%` };

                     const data = await GameApiService.GameList(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
                     );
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
       Action: {
              GetDetail: async (req, res) => {
                     try {
                            const validator = GameApiValidator.GetDetail(req.params);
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

                            const data = await GameApiService.Action.GetDetail(req.params.id);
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
              Create: async (req, res) => {
                     try {
                            const validator = GameApiValidator.Create(req.body);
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

                            const data = await GameApiService.Action.Create(req.body);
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
              Update: async (req, res) => {
                     try {
                            const validator = GameApiValidator.Update(req.body);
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

                            const data = await GameApiService.Action.Update(req.body);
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
              Delete: async (req, res) => {
                     try {
                            const validator = GameApiValidator.Delete(req.body);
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

                            const data = await GameApiService.Action.Delete(req.body.id);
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
       }
};
