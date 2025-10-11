const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const AppSettingValidator = require("@Validations/cms/app.setting.validate");
const AppSettingService = require("@Services/http/cms/app.setting.service");

module.exports = {
       ListSetting: async (req, res) => {
              try {
                     var validator;
                     validator = AppSettingValidator.GetListAppSetting(req.query);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};

                     if (!!req.query.key) match.key = { [Op.like]: `%${req.query.key}%` };
                     if (!!req.query.value) match.value = { [Op.like]: `%${req.query.value}%` };
                     if (!!req.query.description) match.description = { [Op.like]: `%${req.query.description}%` };
                     if (!!req.query.tag) match.tag = { [Op.like]: `%${req.query.tag}%` };

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : [];
                     const distinct = false;

                     const update = await AppSettingService.GetListAppSetting(
                            page,
                            limit,
                            sort,
                            match,
                            assocScopes,
                            distinct,
                            attributes,
                     );
                     return res.status(200).json(update);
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
       CreateSetting: async (req, res) => {
              try {
                     var validator;
                     validator = AppSettingValidator.CreateAppSetting(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     const update = await AppSettingService.CreateAppSetting(req.body);
                     return res.status(200).json(update);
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
       UpdateSetting: async (req, res) => {
              try {
                     req.body.id = req.params.id;
                     var validator;
                     validator = AppSettingValidator.UpdateAppSetting(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     const update = await AppSettingService.UpdateAppSetting(req.body);
                     return res.status(200).json(update);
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
       DeleteSetting: async (req, res) => {
              try {
                     req.body.id = req.params.id;
                     var validator;
                     validator = AppSettingValidator.DeleteAppSetting(req.body);
                     if (!validator.stopOnFirstFailure().validate())
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                          ),
                                   );
                     const update = await AppSettingService.DeleteAppSetting(req.body);
                     return res.status(200).json(update);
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
