const env = require("@Configs/env");
const Sentry = require("@sentry/node");

if (env.ENV_ENVIROMENT == "production" && env.SENTY_DSN) Sentry.init({ dsn: env.SENTY_DSN });

module.exports = (app) => {
       if (env.ENV_ENVIROMENT == "production" && env.SENTY_DSN) Sentry.setupExpressErrorHandler(app);
};
