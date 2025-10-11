const { strToInt } = require("@Utils/string/number");
const UserValidator = require("@Validations/app/user.validate");
const UserService = require("@Services/http/app/user.service");

module.exports = {
       GetListUsers: async (req, res) => {
              try {
                     const validator = UserValidator.GetListUser(req.query);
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

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     let match = {};
                     let assocScopes = ["withRole"];
                     let distinct = false;

                     if (!!req.query.name) match.name = req.query.name;
                     if (!!req.query.username) match.username = req.query.username;
                     if (!!req.query.phone) match.phone = req.query.phone;
                     if (!!req.query.email) match.email = req.query.email;

                     const users = await UserService.GetListUsers(page, limit, sort, match, assocScopes, distinct, {
                            exclude: ["password", "role", "deletedAt"],
                            // include: []
                     });

                     return res.status(200).json(users);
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
       GetUserInfo: async (req, res) => {
              const validator = UserValidator.GetUserInfo(req.params);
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

              try {
                     const { id } = req.params;
                     const user = await UserService.GetUserInfo(id);
                     return res.status(200).json(user);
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
       CheckValidNickname: async (req, res) => {
              const validator = UserValidator.CheckValidNickname(req.query);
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

              try {
                     const { nickname } = req.query;
                     const user = await UserService.CheckValidNickname(nickname);
                     return res.status(200).json(user);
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
       UserAction: {
              UpdateUserInfo: async (req, res) => {
                     try {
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
              DeleteUser: async (req, res) => {
                     try {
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
       },
};
