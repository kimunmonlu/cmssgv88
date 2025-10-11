const moment = require("moment-timezone");
moment.tz.setDefault("Asia/Ho_Chi_Minh");
const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const PermissionValidator = require("@Validations/cms/app.permission.validate");
const PermissionService = require("@Services/http/cms/app.permission.service");

module.exports = {
       ListPermSystem: async (req, res) => {
              try {
                     const permission = await PermissionService.GetListPermSystem();
                     return res.status(200).json(permission);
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
       ListGroups: async (req, res) => {
              try {
                     const validator = PermissionValidator.GetListGroups(req.query);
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

                     let match = {};
                     let assocScopes = ["withPermissionAllow"];
                     let distinct = false;

                     // filter query key and add to filter object
                     // for (var key in req.query) (Object.prototype.hasOwnProperty.call(AppUserEnties, key)) ? match[key] = req.query[key] : null;

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     if (req.query.from || req.query.to) {
                            const format = "DD-MM-YYYY";
                            const from = req.query.from ? req.query.from : moment().subtract(10, "y").format(format);
                            const to = req.query.to ? req.query.to : moment().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          moment(from, format).startOf("days").format(),
                                          moment(to, format).endOf("days").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.name)
                            match.name = {
                                   [Op.like]: "%" + req.query.name + "%",
                            };

                     const data = await PermissionService.GetListGroups(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            {
                                   exclude: ["deletedAt"],
                                   // include: []
                            },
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
       GetGroupInfo: async (req, res) => {
              const validator = PermissionValidator.GetGroupInfo(req.params);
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
                     const info = await PermissionService.GetGroupInfo(id);
                     return res.status(200).json(info);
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
       ListPermissions: async (req, res) => {
              try {
                     const validator = PermissionValidator.GetListPermissions(req.query);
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

                     let match = {};
                     let assocScopes = [];
                     let distinct = false;

                     // set default page number & limit record on page
                     const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
                     const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
                     const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

                     // set default date and time filter
                     if (req.query.from || req.query.to) {
                            const format = "DD-MM-YYYY";
                            const from = req.query.from ? req.query.from : moment().subtract(10, "y").format(format);
                            const to = req.query.to ? req.query.to : moment().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          moment(from, format).startOf("days").format(),
                                          moment(to, format).endOf("days").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.name)
                            match.name = {
                                   [Op.like]: "%" + req.query.name + "%",
                            };

                     const data = await PermissionService.GetListPermissions(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            {
                                   exclude: ["deletedAt"],
                                   // include: []
                            },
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
       GetPermissionInfo: async (req, res) => {
              const validator = PermissionValidator.GetPermissionInfo(req.params);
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
                     const info = await PermissionService.GetPermissionInfo(id);
                     return res.status(200).json(info);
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
       Action: {
              CreateRole: async (req, res) => {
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
              CreatePerm: async (req, res) => {
                     const validator = PermissionValidator.CreatePermission(req.body);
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
