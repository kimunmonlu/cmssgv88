const { Op } = require("sequelize");
const { strToInt } = require("@Utils/string/number");
const SicboValidator = require("@Validations/cms/games/sicbo/history.validate");
const SicboService = require("@Services/http/cms/games/sicbo.service");
const SicboHistoryService = require("@Services/http/cms/games/sicbo/history.service");

module.exports = {
    HistoryBet: async (req, res) => {
        try {
            const validator = SicboValidator.GetHistoryBet(req.query);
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

            const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
            const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
            const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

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
            if (!!req.query.bet_door) match.bet_door = req.query.bet_door;
            if (!!req.query.bet_amount) match.bet_amount = req.query.bet_amount;
            if (!!req.query.status) match.status = req.query.status;
            if (!!req.query.session) match.session = req.query.session;

            const data = await SicboHistoryService.GetHistoryBet(
                page,
                limit,
                sort,
                match,
                assocScopes,
                distinct,
                {
                    exclude: ["deletedAt"],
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
    HistoryBetDetailByBetDoor: async (req, res) => {
        console.log(req.query);
        try {
            const validator = SicboValidator.GetHistoryBetDetailByBetDoor(req.query);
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

            const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
            const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
            const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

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

            if (!!req.query.room_code) match.room_code = req.query.room_code;
            if (!!req.query.bet_door) match.bet_door = req.query.bet_door;
            if (!!req.query.session_id) match.session_id = req.query.session_id;

            const data = await SicboHistoryService.GetHistoryBetDetailByBetDoor(req.query);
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
    GetListBalanceFluctRoom: async (req, res) => {
        try {
            const validator = SicboValidator.GetListBalanceFluctRoom(req.query);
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

            const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
            const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
            const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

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
            if (!!req.query.type) match.type = req.query.type;
            if (!!req.query.amount) match.amount = req.query.amount;

            const data = await SicboHistoryService.GetListBalanceFluctRoom(
                page,
                limit,
                sort,
                match,
                assocScopes,
                distinct,
                {
                    exclude: ["deletedAt"],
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
    GetListContractorBet: async (req, res) => {
        try {
            const validator = SicboValidator.GetListContractorBet(req.params);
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

            const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
            const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
            const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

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

            match.room_code = req.params.room_code;
            match.contractor_username = req.params.contractor_username;

            if (!!req.query.id) match.id = req.query.id;
            if (!!req.query.bet_door) match.bet_door = req.query.bet_door;
            if (!!req.query.bet_amount) match.bet_amount = req.query.bet_amount;
            if (!!req.query.status) match.status = req.query.status;

            const data = await SicboHistoryService.GetListContractorBet(
                page,
                limit,
                sort,
                match,
                assocScopes,
                distinct,
                {
                    exclude: ["deletedAt"],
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
    GetHistorySesion: async (req, res) => {
        try {
            const validator = SicboValidator.GetHistorySesion(req.query);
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

            const page = strToInt(req.query.page, true) ? strToInt(req.query.page, true) : 1;
            const limit = strToInt(req.query.limit, true) ? strToInt(req.query.limit, true) : 10;
            const sort = req.query.sort ? req.query.sort.toUpperCase() : "DESC";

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
            if (!!req.query.session) match.session = req.query.session;
            if (!!req.query.status) match.status = req.query.status;

            const data = await SicboHistoryService.GetHistorySesion(
                page,
                limit,
                sort,
                match,
                assocScopes,
                distinct,
                {
                    exclude: ["deletedAt"],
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
};
