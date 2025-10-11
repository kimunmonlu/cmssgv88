module.exports = {
       apps: [
              {
                     name: 'CRON TASKS: REFUND BET',
                     script: 'src/app/schedules/index.js',
                     log_date_format: "YYYY-MM-DD HH:mm:ss",
                     watch: false
              },
              {
                     name: 'AGENT CALC PROFIT',
                     script: 'src/app/schedules/agent/calcProfit/index.js',
                     log_date_format: "YYYY-MM-DD HH:mm:ss",
                     watch: false
              },
              {
                     name: 'REFUND USER BET: SCAN TASK',
                     script: 'src/app/schedules/refund_bet/index.js',
                     log_date_format: "YYYY-MM-DD HH:mm:ss",
                     watch: false
              },
              {
                     name: 'REFUND AGENT BET: SCAN TASK',
                     script: 'src/app/schedules/agent/refund_bet/index.js',
                     log_date_format: "YYYY-MM-DD HH:mm:ss",
                     watch: false
              },
       ]
};
