const env = require("@Env");
const path = require("path");
const cors = require("cors");
// const helmet = require("helmet");
const xss = require("xss-clean");
const express = require("express");
const app = express();
const expressWs = require("express-ws")(app);
const bodyParser = require("body-parser");
const morgan = require("morgan");
const compression = require("compression");

// Serve Cors Allow Origin
app.use(
       cors({
              credentials: true,
              // origin: (env.ENV_ENVIROMENT == "production") ? require("@Configs/cors").ORIGIN: "*",
              origin: "*",
              methods: require("@Configs/cors").METHOD,
              optionsSuccessStatus: 200,
       }),
);

// Tăng giới hạn kích thước cho JSON payload
app.use(bodyParser.json({ limit: "50mb" })); // Đặt giới hạn là 50MB
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true })); // Cũng tăng giới hạn cho dữ liệu URL-encoded

// Pasre Form data type = file
app.use(
       require("express-fileupload")({
              useTempFiles: true,
              tempFileDir: "/tmp/",
              preserveExtension: true,
       }),
);
// sanitize request data
app.use(xss());
// Add Client Ip to Request
app.use(require("@Utils/express").expressRequestId);
// Add Request ID to Request
app.use(require("@Utils/express").expressHeaderClientIp);
// sử dụng để log mọi request ra console và file
env.SERVER_LOG_REQUEST === "true" &&
       app.use(
              morgan(
                     "[:date[iso]][:method :url HTTP/:http-version] Completed with status :status in :response-time ms",
              ),
       );

// Log tất cả request vào file
app.use((req, res, next) => {
       const timestamp = new Date().toISOString();
       const logMessage = `[${timestamp}] REQUEST: ${req.method} ${req.url} - IP: ${req.ip} - User-Agent: ${req.get('User-Agent')}`;
       console.log(logMessage);
       
       // Log response khi hoàn thành
       const originalSend = res.send;
       res.send = function(data) {
              const responseTime = Date.now() - req.startTime;
              const responseLog = `[${new Date().toISOString()}] RESPONSE: ${req.method} ${req.url} - Status: ${res.statusCode} - Time: ${responseTime}ms`;
              console.log(responseLog);
              return originalSend.call(this, data);
       };
       
       req.startTime = Date.now();
       next();
});
// sử dụng để log
// app.use(require("express-winston").logger(require("@Utils/logger").expressLoggerInstance));
// app.use(require("express-winston").errorLogger(require("@Utils/logger").expressLoggerError));

// specify the view engine is ejs
app.set("view engine", "ejs");
// specify the view folder is view
app.set("views", path.join(__dirname, "../views"));
// Serve static html, js, css, and image files from the 'public' directory
app.use(express.static(path.join(__dirname, "../public")));
// Serve compression request response
app.use(compression());

// Initialize original objects, function...  when the application runs
require("@Loaders")(expressWs.getWss(), app);

// Initialize services running in the background
// require("@Services")();

// Initialize the plugins to run when application runs
// require("@Plugins")();

// Initialize the routers websocket
require("@Routers/socket")(app);

// Initialize the routers rest api
app.use("/", require("@Routers/http"));

// Error handling middleware
app.use((err, req, res, next) => {
       const errorLog = `[${new Date().toISOString()}] ERROR: ${req.method} ${req.url} - ${err.message} - Stack: ${err.stack}`;
       console.error(errorLog);
       res.status(500).json({ error: 'Internal Server Error' });
});

const server = app.listen(env.SERVER_PORT, () => {
       console.info(">>> Express server is running at port %d in %s mode!", env.SERVER_PORT, env.ENV_ENVIROMENT);
       console.log(`>>> Server allowed CORS origins: [${require("@Configs/cors").ORIGIN.join(", ")}]`);
       console.log(`>>> Server allowed CORS methods: [${require("@Configs/cors").METHOD.join(", ")}]`);
       console.log(`>>> Server Jwt Token lifetime: ${env.JWT_EXPIRES_IN}`);
       console.log(">>> Press CTRL-C to stop server...\n");
});

// Export server handle
module.exports = server;
