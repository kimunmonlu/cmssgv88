const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const XocdiaValidator = require("@Validations/cms/games/xocdia.validate");
const XocdiaService = require("@Services/http/cms/games/xocdia.service");

module.exports = {
       CreateRoom: async (req, res) => {
              try {
                     let { roomType, roomCode, roomName, roomDesc, roomPassword, roomDealer, roomOwner, roomSettings } =
                            req.body;

                     const data = await XocdiaService.CreateRoom(
                            roomType,
                            roomCode,
                            roomName,
                            roomDesc,
                            roomPassword,
                            roomDealer,
                            roomOwner,
                            roomSettings,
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

              // return res.status(200).json(RESP_DATA.SUCCESS(
              //     "ok",
              //     TEXT_ENUM.ERROR_CODES.SomeErrorsOccurredPleaseTryAgain
              // ));
       },
       SetRoomInfo: async (req, res) => {
              try {
                     // console.log(req.body);
                     // const validator = XocdiaValidator.SetRoomInfo(req.body);
                     // if (!validator.stopOnFirstFailure().validate()) return res.status(200).json(RESP_DATA.ERROR(
                     //     CODE_ENUM.ERROR_FORM.INVALID_FIELD,
                     //     TEXT_ENUM.ERROR_FORM.INVALID_FIELD,
                     //     validator.errors().first()
                     // ));

                     // const initValue;

                     const data = await XocdiaService.SetRoomInfo(req.body);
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
       ListRoom: async (req, res) => {
              try {
                     const validator = XocdiaValidator.GetListGroups(req.query);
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
                     let assocScopes = [
                            // "withDealerInfo"
                     ];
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
                            const from = req.query.from ? req.query.from : OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to ? req.query.to : OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("days").format(),
                                          OS_TIME(to, format).endOf("days").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.room_name)
                            match.room_name = {
                                   [Op.like]: "%" + req.query.room_name + "%",
                            };
                     if (!!req.query.room_code)
                            match.room_code = {
                                   [Op.like]: "%" + req.query.room_code + "%",
                            };
                     if (!!req.query.room_type) match.room_type = req.query.room_type;
                     if (!!req.query.room_password)
                            match.room_password = {
                                   [Op.like]: "%" + req.query.room_password + "%",
                            };

                     const data = await XocdiaService.GetListRoom(page, limit, sort, match, assocScopes, distinct, {
                            exclude: ["deletedAt"],
                            // include: []
                     });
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
       SetRoomPasswd: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomPasswd(req.body);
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
                     const ACTION_ALLOW = ["update", "delete"];
                     if (!ACTION_ALLOW.includes(req.body.action))
                            return res
                                   .status(200)
                                   .json(RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Hành động không hợp lệ!"));
                     const data = await XocdiaService.SetRoomPasswd(
                            req.body.action,
                            req.body.room_code,
                            req.body.password,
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
       SetRoomDealer: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomDealer(req.body);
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
                     const ACTION_ALLOW = ["update", "delete"];
                     if (!ACTION_ALLOW.includes(req.body.action))
                            return res
                                   .status(200)
                                   .json(RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Hành động không hợp lệ!"));

                     const data = await XocdiaService.SetRoomDealer(
                            req.body.action,
                            req.body.room_code,
                            req.body.dealer_id,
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
       SetRoomOwner: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomOwner(req.body);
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
                     const ACTION_ALLOW = ["update", "delete"];
                     if (!ACTION_ALLOW.includes(req.body.action))
                            return res
                                   .status(200)
                                   .json(RESP_DATA.ERROR(CODE_ENUM.ERROR_SERVER.WRONG, "Hành động không hợp lệ!"));
                     const data = await XocdiaService.SetRoomOwner(
                            req.body.action,
                            req.body.room_code,
                            req.body.owner_id,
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
       SetRoomOwnerBalance: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomOwnerBalance(req.body);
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
                     const data = await XocdiaService.SetRoomOwnerBalance(
                            req.user,
                            req.body.room_code,
                            req.body.balance,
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
       GetRoomUser: async (req, res) => {
              try {
                     const validator = XocdiaValidator.GetRoomUser(req.query);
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
                     const data = await XocdiaService.GetRoomUser(req.query.room_code);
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
       ResetSession: async (req, res) => {
              try {
                     const validator = XocdiaValidator.ResetSession(req.body);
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
                     const data = await XocdiaService.ResetSession(req.body.room_code);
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
       SetRoomOpen: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomOpen(req.body);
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
                     const data = await XocdiaService.SetRoomOpen(req.body.room_code);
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
       SetRoomClose: async (req, res) => {
              try {
                     const validator = XocdiaValidator.SetRoomClose(req.body);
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
                     const data = await XocdiaService.SetRoomClose(req.body.room_code);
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
       GetListContractorRegister: async (req, res) => {
              try {
                     const validator = XocdiaValidator.GetListContractorRegister(req.query);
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
                     let assocScopes = [
                            // "withDealerInfo"
                     ];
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
                            const from = req.query.from ? req.query.from : OS_TIME().subtract(10, "y").format(format);
                            const to = req.query.to ? req.query.to : OS_TIME().format(format);
                            match.createdAt = {
                                   [Op.between]: [
                                          OS_TIME(from, format).startOf("days").format(),
                                          OS_TIME(to, format).endOf("days").format(),
                                   ],
                            };
                     }

                     if (!!req.query.id) match.id = req.query.id;
                     if (!!req.query.room_code) match.room_code = req.query.room_code;
                     if (!!req.query.uid) match.uid = req.query.uid;
                     if (!!req.query.username) match.username = req.query.username;
                     if (!!req.query.status) match.status = req.query.status;

                     const data = await XocdiaService.GetListContractorRegister(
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
       CancelSession: async (req, res) => {
              try {
                     const validator = XocdiaValidator.CancelSession(req.body);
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
                     const data = await XocdiaService.CancelSession(req.user, req.body.room_code);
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


       ManagerSession: {
              StartSession: async (req, res) => {
                     try {
                            const data = await XocdiaService.ManagerSession.StartSession(req.user, req.body);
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
              SetEndsEarlySession: async (req, res) => {
                     try {
                            const data = await XocdiaService.ManagerSession.SetEndsEarlySession(req.user, req.body);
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
              StopSession: async (req, res) => {
                     try {
                            const data = await XocdiaService.ManagerSession.StopSession(req.user, req.body);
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
       }
};
