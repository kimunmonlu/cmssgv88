const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const AnnouncementValidator = require("@Validations/cms/app.announcement.validate");
const AnnouncementService = require("@Services/http/cms/app.announcement.service");
const { AppAnnouncementModel } = require("@Models/app/announcement/announcement.model");

module.exports = {
       GetListAnnouncement: async (req, res) => {
              try {
                     const validator = AnnouncementValidator.GetListAnnouncement(req.query);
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

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};

                     const format = "DD-MM-YYYY";

                     if (req.query.from || req.query.to) {
                            const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to || OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("day").format(),
                                          OS_TIME(to, format).endOf("day").format(),
                                   ],
                            };
                     }

                     if (req.query.id) match.id = req.query.id;
                     // if (req.query.from_uid) match.from_uid = req.query.from_uid;
                     // if (req.query.from_username) match.from_username = req.query.from_username;
                     // if (req.query.to_uid) match.to_uid = req.query.to_uid;
                     // if (req.query.to_username) match.to_username = req.query.to_username;
                     if (req.query.admin_id) match.admin_id = req.query.admin_id;
                     if (req.query.admin_username) match.admin_username = req.query.admin_username;

                     if (req.query.title) match.title = { [Op.like]: `%${req.query.title}%` };
                     if (req.query.content)
                            match.content = {
                                   [Op.like]: `%${req.query.content}%`,
                            };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt", "type"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     // Service call
                     const data = await AnnouncementService.GetListAnnouncement(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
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
       GetAnnouncementInfo: async (req, res) => {
              try {
                     const validator = AnnouncementValidator.GetAnnouncementInfo(req.params);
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

                     const data = await AnnouncementService.GetAnnouncementInfo(req.params.id);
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
       CreateAnnouncement: async (req, res) => {
              try {
                     const validator = AnnouncementValidator.CreateAnnouncement(req.body);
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

                     const data = await AnnouncementService.CreateAnnouncement(req.user, req.body);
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
       UpdateAnnouncement: async (req, res) => {
              try {
                     req.body.id = req.params.id;
                     const validator = AnnouncementValidator.UpdateAnnouncement(req.body);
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

                     const data = await AnnouncementService.UpdateAnnouncement(req.user, req.body);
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
       DeleteAnnouncement: async (req, res) => {
              try {
                     const validator = AnnouncementValidator.DeleteAnnouncement(req.params);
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

                     const data = await AnnouncementService.DeleteAnnouncement(req.user, req.params);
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
