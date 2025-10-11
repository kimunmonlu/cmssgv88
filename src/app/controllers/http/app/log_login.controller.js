const LogLoginService = require("@Services/log_login/log_login.service");

module.exports = {
       /**
        * Get login history for current user
        */
       GetMyLoginHistory: async (req, res) => {
              try {
                     const limit = parseInt(req.query.limit) || 10;
                     const history = await LogLoginService.getLoginHistory(req.user.id, limit);
                     
                     return res.status(200).json(
                            RESP_DATA.SUCCESS({
                                   logs: history,
                                   total: history.length,
                            }),
                     );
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

       /**
        * Get login history with user info for current user
        */
       GetMyLoginHistoryWithUserInfo: async (req, res) => {
              try {
                     const limit = parseInt(req.query.limit) || 10;
                     const history = await LogLoginService.getLoginHistoryWithUserInfo(req.user.id, limit);
                     
                     return res.status(200).json(
                            RESP_DATA.SUCCESS({
                                   logs: history,
                                   total: history.length,
                            }),
                     );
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

