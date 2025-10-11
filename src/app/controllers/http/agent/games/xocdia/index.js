const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const XocdiaValidator = require("@Validations/cms/games/xocdia.validate");
const XocdiaService = require("@Services/http/cms/games/xocdia.service");

module.exports = {
       GetListContractorRegister: async (req, res) => {
              try {
                     const validator = XocdiaValidator.GetListContractorRegister(req.query);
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
                     match.room_code = "public_1";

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
                     if (req.query.from || req.query.to) {
                            const format = "DD-MM-YYYY";
                            const from = req.query.from ? req.query.from : OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to ? req.query.to : OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("days").format(),
                                          OS_TIME(to, format).endOf("days").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.room_code) match.room_code = req.query.room_code;
                     if (!!req.query.uid) match.uid = req.query.uid;
                     if (!!req.query.username) match.username = req.query.username;
                     if (!!req.query.status) match.status = req.query.status;

                     const data = await XocdiaService.GetListContractorRegister(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            {
                                   exclude: ["deletedAt"],
                                   // include: []
                            },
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
};
