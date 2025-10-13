const { AppUserUpdateLogModel } = require("@Models/app/user_update_log/user_update_log.model");
class UserUpdateLogService {
       static async logSingleChange(logData) {
              try {
                     const {
                            uid,
                            field_name,
                            old_value,
                            new_value,
                            updated_by,
                            updated_by_type = AppUserUpdateLogModel.UPDATED_BY_TYPE_ENUM.APP,
                            ip = null,
                            user_agent = null,
                            note = null,
                     } = logData;
                     if (old_value === new_value) {
                            return null;
                     }

                     return await AppUserUpdateLogModel.createLog({
                            uid,
                            field_name,
                            old_value: old_value ? String(old_value) : null,
                            new_value: new_value ? String(new_value) : null,
                            updated_by,
                            updated_by_type,
                            ip,
                            user_agent,
                            note,
                     });
              } catch (error) {
                     console.error("Error logging user update:", error);
                     throw error;
              }
       }
       static async logMultipleChanges(logsData) {
              try {
                     const validLogs = logsData.filter((log) => log.old_value !== log.new_value);

                     if (validLogs.length === 0) {
                            return [];
                     }

                     // Convert values to string
                     const formattedLogs = validLogs.map((log) => ({
                            ...log,
                            old_value: log.old_value ? String(log.old_value) : null,
                            new_value: log.new_value ? String(log.new_value) : null,
                            updated_by_type: log.updated_by_type || AppUserUpdateLogModel.UPDATED_BY_TYPE_ENUM.APP,
                     }));

                     return await AppUserUpdateLogModel.createMultipleLogs(formattedLogs);
              } catch (error) {
                     console.error("Error logging multiple user updates:", error);
                     throw error;
              }
       }

       static async logChangesFromObjects({ uid, oldData, newData, updated_by, updated_by_type, ip, user_agent, note }) {
              try {
                     const logs = [];

                     const fieldsToLog = [
                            "phone",
                            "email",
                            "name",
                            "username",
                            "nickname",
                            "avatar",
                            "status",
                            "verify",
                            "account_type",
                            "role",
                            "is_block_chat",
                            "telegram_id",
                            "referral_uid",
                     ];

                     for (const field of fieldsToLog) {
                            if (newData.hasOwnProperty(field) && oldData[field] !== newData[field]) {
                                   logs.push({
                                          uid,
                                          field_name: field,
                                          old_value: oldData[field],
                                          new_value: newData[field],
                                          updated_by,
                                          updated_by_type,
                                          ip,
                                          user_agent,
                                          note,
                                   });
                            }
                     }

                     if (logs.length === 0) {
                            return [];
                     }

                     return await this.logMultipleChanges(logs);
              } catch (error) {
                     console.error("Error logging changes from objects:", error);
                     throw error;
              }
       }
       static async getUserUpdateHistory(uid, options = {}) {
              try {
                     return await AppUserUpdateLogModel.findByUserId(uid, options);
              } catch (error) {
                     console.error("Error getting user update history:", error);
                     throw error;
              }
       }
       static async getFieldUpdateHistory(uid, field_name, limit = 10) {
              try {
                     return await AppUserUpdateLogModel.findByFieldName(uid, field_name, limit);
              } catch (error) {
                     console.error("Error getting field update history:", error);
                     throw error;
              }
       }
       static async getLatestFieldUpdate(uid, field_name) {
              try {
                     return await AppUserUpdateLogModel.getLatestUpdate(uid, field_name);
              } catch (error) {
                     console.error("Error getting latest field update:", error);
                     throw error;
              }
       }
}

module.exports = UserUpdateLogService;

