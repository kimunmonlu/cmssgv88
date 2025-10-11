const AuthService = require("@Services/http/agent/auth.service");
const UserService = require("@Services/http/agent/user.service");
const AuthValidator = require("@Validations/agent/auth.validate");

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

              const cacheAction = {
                     key: `agent:${req.user.id}:list_ref_users`,
                     time: 10,
              };
              let listRefUsers;
              const checkRedis = await REDIS.get(cacheAction.key);
              if (checkRedis) listRefUsers = checkRedis;
              if (!checkRedis) {
                     const getRefUser = await UserService.GetAllRefUserByAgent(req.user);
                     listRefUsers = getRefUser || [];
                     await REDIS.setex(cacheAction.key, cacheAction.time, listRefUsers);
              }
              req.ref_users = listRefUsers || [];
              next();
       } catch (e) {
              console.log(e);
              return res
                     .status(200)
                     .json(RESP_DATA.ERROR(CODE_ENUM.ERROR_AUTH.TOKEN_INVALID, TEXT_ENUM.ERROR_AUTH.TOKEN_INVALID));
       }
};
