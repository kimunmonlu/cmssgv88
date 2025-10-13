const JwtToken = require("@Utils/jwt");
const AuthValidator = require("@Validations/app/auth.validate");
const AuthService = require("@Services/http/app/auth.service");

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
                     const login = await AuthService.LoginWithAccount(username, password,req);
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
       RegisterAccount: async (req, res) => {
              const validator = AuthValidator.RegisterAccount(req.body);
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
                     const createUser = await AuthService.CreateUser(req.body);
                     res.status(200).json(createUser);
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
       ChangePassword: async (req, res) => {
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

              try {
                     const { password, new_password, otp } = req.body;
                     const post = await AuthService.ChangePassword(req.user.id, password, new_password, otp);
                     return res.status(200).json(post);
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
       GetOtpWithAccount: async (req, res) => {
              const validator = AuthValidator.GetOtpWithAccount(req.body);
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
                     const { username } = req.body;
                     const getOTP = await AuthService.GetOtpWithAccount(username);
                     return res.status(200).json(getOTP);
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
       RecoverPassword: async (req, res) => {
              const validator = AuthValidator.RecoverPassword(req.body);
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
                     const { username, otp, password } = req.body;
                     const recoverPassword = await AuthService.RecoverPassword(username, otp, password);
                     return res.status(200).json(recoverPassword);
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
