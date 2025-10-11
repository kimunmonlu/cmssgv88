const JwtToken = require("@Utils/jwt");
const AuthValidator = require("@Validations/cms/auth.validate");
const AuthService = require("@Services/http/cms/auth.service");

module.exports = {
       ValidateToken: async (req, res) => {
              const validator = AuthValidator.CheckToken(req.query);
              if (!validator.stopOnFirstFailure().validate())
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          validator.errors().first(),
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              const { token } = req.query;

              try {
                     const checkToken = await AuthService.CheckToken(token);
                     return res.status(200).json(checkToken);
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
       RefeshToken: async (req, res) => {
              const validator = AuthValidator.CheckToken(req.query);
              if (!validator.stopOnFirstFailure().validate())
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          validator.errors().first(),
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              const { token } = req.query;
              try {
                     const checkToken = await AuthService.CheckToken(token);
                     if (checkToken["error_code"] == 0 && checkToken["data"]) {
                            return res.status(200).json(
                                   RESP_DATA.SUCCESS({
                                          user: checkToken.data,
                                          access_token: await JwtToken.CreateToken(checkToken),
                                          refresh_token: await JwtToken.CreateRefreshToken(checkToken),
                                   }),
                            );
                     } else {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                                 TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          ),
                                   );
                     }
              } catch (e) {
                     console.log(e);
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              }
       },
       LoginAccount: async (req, res) => {
              const validator = AuthValidator.LoginAccount(req.body);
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
                     const { username, password } = req.body;
                     const login = await AuthService.LoginWithAccount(username, password);
                     return res.status(200).json(login);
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
       // RegisterAccount: async (req, res) => {
       //     const validator = AuthValidator.RegisterAccount(req.body);
       //     if (!validator.stopOnFirstFailure().validate()) return res.status(200).json(RESP_DATA.ERROR(
       //         CODE_ENUM.ERROR_FORM.INVALID_FIELD,
       //         TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
       //         validator.errors().first()
       //     ));

       //     try {
       //         const createUser = await AuthService.CreateUser(req.body);
       //         res.status(200).json(createUser);
       //     } catch (e) {
       //         console.log(e);
       //         return res.status(200).json(RESP_DATA.ERROR(
       //             CODE_ENUM.ERROR_SERVER.WRONG,
       //             TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
       //         ));
       //     }
       // },
       ChangePassword: async (req, res) => {
              try {
                     const validator = AuthValidator.ChangePassword(req.body);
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
                     const data = await AuthService.ChangePassword(
                            req.user.id,
                            req.body.old_password,
                            req.body.new_password,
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
