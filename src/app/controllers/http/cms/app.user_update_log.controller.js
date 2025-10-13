const UserUpdateLogService = require("@Services/http/app/user_update_log.service");
const { strToInt } = require("@Utils/string/number");

module.exports = {
       GetUserUpdateHistory: async (req, res) => {
              try {
                     const { id } = req.params;
                     const { field_name, limit = 50 } = req.query;

                     const userId = strToInt(id, true);
                     if (!userId) {
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Invalid user ID",
                                   ),
                            );
                     }

                     const options = {
                            limit: strToInt(limit, true) || 50,
                     };

                     if (field_name) {
                            options.field_name = field_name;
                     }

                     const history = await UserUpdateLogService.getUserUpdateHistory(userId, options);

                     return res.status(200).json(RESP_DATA.SUCCESS(history));
              } catch (e) {
                     console.error("[GetUserUpdateHistory] Error:", e);
                     return res.status(200).json(
                            RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_SERVER.WRONG,
                                   TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                            ),
                     );
              }
       },
       GetFieldUpdateHistory: async (req, res) => {
              try {
                     const { id, field_name } = req.params;
                     const { limit = 20 } = req.query;

                     const userId = strToInt(id, true);
                     if (!userId) {
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Invalid user ID",
                                   ),
                            );
                     }

                     if (!field_name) {
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Field name is required",
                                   ),
                            );
                     }

                     const history = await UserUpdateLogService.getFieldUpdateHistory(
                            userId,
                            field_name,
                            strToInt(limit, true) || 20,
                     );

                     return res.status(200).json(RESP_DATA.SUCCESS(history));
              } catch (e) {
                     console.error("[GetFieldUpdateHistory] Error:", e);
                     return res.status(200).json(
                            RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_SERVER.WRONG,
                                   TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                            ),
                     );
              }
       },
       GetLatestFieldUpdate: async (req, res) => {
              try {
                     const { id, field_name } = req.params;

                     const userId = strToInt(id, true);
                     if (!userId) {
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Invalid user ID",
                                   ),
                            );
                     }

                     if (!field_name) {
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                          "Field name is required",
                                   ),
                            );
                     }
                     const latestUpdate = await UserUpdateLogService.getLatestFieldUpdate(userId, field_name);
                     return res.status(200).json(RESP_DATA.SUCCESS(latestUpdate));
              } catch (e) {
                     return res.status(200).json(
                            RESP_DATA.ERROR(
                                   CODE_ENUM.ERROR_SERVER.WRONG,
                                   TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain,
                            ),
                     );
              }
       },
};

