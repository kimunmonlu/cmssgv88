const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const EventValidator = require("@Validations/cms/event.validate");
const EventService = require("@Services/http/cms/event.service");

module.exports = {
       List: async (req, res) => {
              try {
                     const validator = EventValidator.List(req.query);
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
                            // "eventFirstDeposit",
                            // "withTransactionInfo",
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
                     if (!!req.query.transaction_id) match.transaction_id = req.query.transaction_id;
                     if (!!req.query.isReceiveReward) match.isReceiveReward = req.query.isReceiveReward;
                     if (!!req.query.isCanReceiveReward) match.isCanReceiveReward = req.query.isCanReceiveReward;
                     if (!!req.query.event_status) match.event_status = req.query.event_status;

                     const data = await EventService.FirstDeposit.List(page, limit, sort, match, assocScopes, distinct, {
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
