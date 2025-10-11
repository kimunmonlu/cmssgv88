const ReportService = require("@Services/http/agent/report.service");
const format = "DD-MM-YYYY";

module.exports = {
       Overview: async (req, res) => {
              try {
                     // if (!req.query.from && !req.query.to) return res.status(200).json(RESP_DATA.ERROR(
                     //     CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                     //     "Ngày bắt đầu và ngày kết thúc là bắt buộc"
                     // ));

                     if (!req.query.from && !req.query.to) {
                            req.query.from = OS_TIME().startOf("year").format(format);
                            req.query.to = OS_TIME().endOf("year").format(format);
                     }

                     // validate from
                     if (!OS_TIME(req.query.from, format, true).isValid())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Ngày bắt đầu không hợp lệ",
                                          ),
                                   );

                     // validate to
                     if (!OS_TIME(req.query.to, format, true).isValid())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 "Ngày kết thúc không hợp lệ",
                                          ),
                                   );

                     let game_type = req.query.game_type || "all";

                     const data = await ReportService.Overview(req, req.query.from, req.query.to, game_type);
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
