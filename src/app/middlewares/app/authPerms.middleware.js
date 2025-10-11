const RoleService = require("@Services/http/app/role.service");

module.exports = (permsRequired = []) => {
       if (typeof roles === "string") roles = [roles];
       return (req, res, next) => {
              try {
                     if (!Object.hasOwn(req.user, "user_role"))
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          {
                                                 error: "Missing user_role in user data!",
                                          },
                                   ),
                            );

                     if (!Object.hasOwn(req.user.user_role, "role_permission"))
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          {
                                                 error: "Missing role_permission in user role data!",
                                          },
                                   ),
                            );

                     if (!Object.hasOwn(req.user.user_role.role_permission, "permissions_allow"))
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          {
                                                 error: "Missing permissions_allow in user role permission data!",
                                          },
                                   ),
                            );

                     const userRolePerms = req.user.user_role.role_permission.permissions_allow;
                     const allowAccess = RoleService.validatePerms(permsRequired, userRolePerms);

                     if (!allowAccess)
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          {
                                                 error: "Permission Required!",
                                          },
                                   ),
                            );

                     next();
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
       };
};
