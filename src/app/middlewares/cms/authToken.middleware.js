const AuthService = require("@Services/http/cms/auth.service");
const AuthValidator = require("@Validations/cms/auth.validate");

module.exports = async (req, res, next) => {
       try {
              const token = req.header("Authorization")
                     ? req.header("Authorization").replace("Bearer ", "") // Lấy từ header
                     : req.query.access_token; // Lấy từ query string (URL)

              const validator = AuthValidator.CheckToken({ token });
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
              const userInfo = await AuthService.CheckToken(token);
              // Set User Model To Request
              if (userInfo.error_code !== 0)
                     return res
                            .status(200)
                            .json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                          validator.errors().first(),
                                          TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID,
                                   ),
                            );
              req.user = userInfo.data;
              next();
       } catch (e) {
              // console.log(e);
              return res
                     .status(200)
                     .json(RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID));
       }
};
