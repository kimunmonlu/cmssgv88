const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const UserValidator = require("@Validations/agent/user.validate");
const UserService = require("@Services/http/agent/user.service");
const { AppUserModel } = require("@Models/app/user/user.model");

module.exports = {
       GetListUsers: async (req, res) => {
              try {
                     // Validate input
                     const validator = UserValidator.GetListUser(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const time_range = {};
                     let game_type = "all";
                     const format = "DD-MM-YYYY";
                     match.referral_uid = req.user.id;
                     match.is_bot = false;
                     match.account_type = AppUserModel.ACCOUNT_TYPE_ENUM.CUSTOMER;

                     const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                     const to = req.query.to || OS_TIME().format(format);
                     time_range.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, format).startOf("day").format(),
                                   OS_TIME(to, format).endOf("day").format(),
                            ],
                     };

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.account_type) match.account_type = req.query.account_type;
                     if (req.query.status) match.status = req.query.status;
                     if (req.query.name) match.name = { [Op.like]: `%${req.query.name}%` };
                     if (req.query.username)
                            match.username = {
                                   [Op.like]: `%${req.query.username}%`,
                            };
                     if (req.query.phone) match.phone = { [Op.like]: `%${req.query.phone}%` };
                     if (req.query.email) match.email = { [Op.like]: `%${req.query.email}%` };
                     if (req.query.referral_uid) match.referral_uid = req.query.referral_uid;
                     if (req.query.telegram_id) match.telegram_id = req.query.telegram_id;
                     if (req.query.nickname)
                            match.nickname = {
                                   [Op.like]: `%${req.query.nickname}%`,
                            };


                     if (req.query.game_type) game_type = req.query.game_type;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await UserService.GetListUsers(
                            page,
                            limit,
                            sort,
                            match,
                            time_range,
                            game_type,
                            assocScopes,
                            distinct,
                            attributes,
                     );

                     return res.status(200).json(data);
              } catch (e) {
                     console.error(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_SERVER.WRONG,
                                          TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                                   ),
                            );
              }
       }
}
