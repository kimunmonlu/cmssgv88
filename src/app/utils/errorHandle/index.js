process.on("unhandledRejection", (reason, p) => {
       console.error(reason, "Unhandled Rejection at Promise", p);
});
process.on("uncaughtException", (err) => {
       console.error(err, "Uncaught Exception thrown");
});

process.on("SIGINT", () => {
       console.log("Gracefully shutting down...");
       // Ghi nhật ký và đóng tài nguyên
       flushLogs(() => {
              process.exit(0);
       });
});

function flushLogs(callback) {
       // Ghi nhật ký vào tệp hoặc hệ thống ghi nhật ký
       console.log("Flushing logs...");
       setTimeout(callback, 1000);
}
