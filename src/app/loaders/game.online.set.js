const AppAuthService = require("@Services/http/app/auth.service");
const CmsAuthService = require("@Services/http/cms/auth.service");

module.exports = async () => {
       AppAuthService.SetOnlineStatusPayerSystem();
       CmsAuthService.SetOnlineStatusCmsUserSystem();
};
