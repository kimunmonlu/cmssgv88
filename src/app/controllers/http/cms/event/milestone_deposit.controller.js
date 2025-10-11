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
                     if (!!req.query.currentMilestone) match.currentMilestone = req.query.currentMilestone;
                     if (!!req.query.event_status) match.event_status = req.query.event_status;
                     // Lọc theo sự kiện đang diễn ra trong tuần này (từ thứ 2 đến chủ nhật, múi giờ +7)
                     if (!!req.query.is_going_on) {
                            // Nếu là 1 thì lọc match.weekStart từ thứ 2 gần nhất đến hiện tại, ngược lại thì lọc nhỏ hơn thứ 2 gần nhất
                            const weekStart = OS_TIME().utcOffset(7).startOf("week").toDate(); // Thứ 2 gần nhất
                            if (req.query.is_going_on == "1") {
                                   // Đang diễn ra: tuần hiện tại trở đi
                                   match.weekStart = { [Op.gte]: weekStart };
                            } else {
                                   // Đã kết thúc: trước tuần hiện tại
                                   match.weekStart = { [Op.lt]: weekStart };
                            }
                     }

                     const data = await EventService.MilestoneDeposit.List(page, limit, sort, match, assocScopes, distinct, {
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
