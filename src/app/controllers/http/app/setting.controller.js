const AppSettingValidator = require("@Validations/app/setting.validate");
const AppSettingService = require("@Services/http/app/setting.service");

module.exports = {
    GetAppSetting: async (req, res) => {
        try {
            var validator;
            validator = AppSettingValidator.GetAppSetting(req.query);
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

            const update = await AppSettingService.GetAppSetting(req.query.keys);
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
