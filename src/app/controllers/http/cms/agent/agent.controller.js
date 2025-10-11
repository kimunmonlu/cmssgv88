const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const AgentUserValidator = require("@Validations/cms/agent.user.validate");
const AgentUserService = require("@Services/http/cms/agent.user.service");
const { AgentUserModel } = require("@Models/agent/user/user.model");

module.exports = {
       GetListAgentUsers: async (req, res) => {
              try {
                     // Validate input
                     const validator = AgentUserValidator.GetListAgentUser(req.query);
                     if (!validator.stopOnFirstFailure().validate()) {
                            return res
                                   .status(200)
                                   .json(
                                          RESP_DATA.ERROR(
                                                 CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                                                 validator.errors().first(),
                                                 TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                                          ),
                                   );
                     }

                     // Pagination & Sort
                     const page = strToInt(req.query.page, true) || 1;
                     const limit = strToInt(req.query.limit, true) || 10;
                     const sort = req.query.sort?.toUpperCase() || "DESC";

                     // Filters
                     const match = {};
                     const time_range = {};
                     const format = "DD-MM-YYYY";
                     let game_type = "all";

                     const from = req.query.from || OS_TIME().subtract(10, "y").format(format);
                     const to = req.query.to || OS_TIME().format(format);
                     time_range.createdAt = {
                            [Op.between]: [
                                   OS_TIME(from, format).startOf("day").format(),
                                   OS_TIME(to, format).endOf("day").format(),
                            ],
                     };

                     if (req.query.id) match.id = req.query.id;
                     if (req.query.status) match.status = req.query.status;
                     if (req.query.name) match.name = { [Op.like]: `%${req.query.name}%` };
                     if (req.query.username)
                            match.username = {
                                   [Op.like]: `%${req.query.username}%`,
                            };
                     if (req.query.referral_code) match.referral_code = req.query.referral_code;
                     if (req.query.phone) match.phone = { [Op.like]: `%${req.query.phone}%` };
                     if (req.query.email) match.email = { [Op.like]: `%${req.query.email}%` };

                     if (req.query.game_type) game_type = req.query.game_type;

                     // Attributes (select fields) & assocScopes (relations)
                     const sensitiveFields = ["password", "role", "deletedAt"];
                     const selectedFields = req.query.fields
                            ?.split(",")
                            .map((f) => f.trim())
                            .filter(Boolean);

                     const attributes = selectedFields?.length ? selectedFields : { exclude: sensitiveFields };

                     const assocScopes = selectedFields?.length ? [] : ["withConfig"];
                     const distinct = false;

                     // Service call
                     const data = await AgentUserService.GetListAgentUsers(
                            page,
                            limit,
                            sort,
                            match,
                            time_range,
                            game_type,
                            assocScopes,
                            distinct,
                            attributes,
                     );

                     return res.status(200).json(data);
              } catch (e) {
                     console.error(e);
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
       CreateAgentUser: async (req, res) => {
              try {
                     const validator = AgentUserValidator.CreateAgentUser(req.body);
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

                     const create = await AgentUserService.CreateAgentUser(req.body);
                     return res.status(200).json(create);
              } catch (error) {
                     console.log(error);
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
       GetAgentInfo: async (req, res) => {
              const validator = AgentUserValidator.GetAgentInfo(req.params);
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
                     const info = await AgentUserService.GetAgentInfo(id);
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
              UpdateAgentInfo: async (req, res) => {
                     let validator;
                     validator = AgentUserValidator.GetAgentInfo(req.params);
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
                     // console.log(req.body);
                     req.body.id = req.params.id;
                     validator = AgentUserValidator.UpdateAgentInfo(req.body);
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
                            const update = await AgentUserService.UpdateAgentInfo(req.body);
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
              UpdateAgentPassword: async (req, res) => {
                     let validator;
                     validator = AgentUserValidator.GetAgentInfo(req.params);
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
                     req.body.id = req.params.id;
                     validator = AgentUserValidator.UpdateAgentPassword(req.body);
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
                            const update = await AgentUserService.UpdateAgentPassword(req.body);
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
              DeleteAgent: async (req, res) => {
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
              UpdateAgentConfig: async (req, res) => {
                     try {
                            let validator;
                            validator = AgentUserValidator.GetAgentInfo(req.params);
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
                            // console.log(req.body);
                            req.body.id = req.params.id;

                            validator = AgentUserValidator.UpdateAgentConfig(req.body);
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
                                   const update = await AgentUserService.UpdateAgentConfig(req.body);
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
