const { CmsUserModel } = require("@Models/cms/user/user.model");

const validatePerms = (permsRequired = [], userPerms = []) => {
       if (userPerms.length <= 0) return false;
       let isAllowNext = true;
       for (const permsReq of permsRequired) {
              const userP = userPerms.find((item) => item.position === permsReq);
              if (userP) {
                     if (userP.allow == true) {
                            continue;
                     } else {
                            isAllowNext = false;
                            break;
                     }
              } else {
                     isAllowNext = false;
                     break;
              }
       }
       return isAllowNext;
};

module.exports = (permsRequired = []) => {
       if (typeof permsRequired === "string") permsRequired = [permsRequired];
       return (req, res, next) => {
              // bỏ qua nếu user có role là root
              if (req.user.role == CmsUserModel.ROLE_ENUM.SUPER_ADMIN) return next();

              try {
                     if (!Object.hasOwn(req.user, "permissions"))
                            return res.status(200).json(
                                   RESP_DATA.ERROR(
                                          CODE_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          TEXT_ENUM.ERROR_AUTH.REQUIRED_PERMISSION,
                                          {
                                                 error: "Permission Required!",
                                          },
                                   ),
                            );

                     const userRolePerms = req.user.permissions;
                     const allowAccess = validatePerms(permsRequired, userRolePerms);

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
                     // console.log(e);
                     return res.status(200).json({
                            status: false,
                            msg: ERROR_AUTH.NO_ACCESS,
                            code: "err_exception",
                     });
              }
       };
};
