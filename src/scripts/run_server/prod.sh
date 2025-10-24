# #!/usr/bin/env bash

# # Chạy server.js (server chính) và in log ra console
# node src/app/server.js | sed 's/^/[SERVER] /' &

# # dừng 15s để server chính chạy xong
# sleep 15

# # cron job cho các task
# node src/app/schedules/index.js | sed 's/^/[CRON TASKS] /' &

# # task tính toán doanh thu đại lý
# node src/app/schedules/agent/calcProfit/index.js | sed 's/^/[AGENT CALC PROFIT] /' &

# # task hoàn trả cược cho người chơi
# node src/app/schedules/refund_bet/index.js | sed 's/^/[REFUND USER BET] /' &

# # Giữ script chạy mãi để container không dừng
# wait

#!/usr/bin/env bash

# Chạy server chính và in log ra console
node --openssl-legacy-provider src/app/server.js | sed 's/^/[SERVER] /' &

# Đợi server chạy xong
sleep 15

# Vòng lặp kiểm tra trạng thái PM2 mỗi 30 phút
(
       while true; do
              sleep 1800
              echo "[PM2] Check Service Tasks: $(date '+%d-%m-%Y %H:%M:%S')"
              pm2 list
       done
) &

# In thông báo khởi động task
(
       sleep 1 # để chắc chắn pm2-runtime đã lên
       echo "[PM2] Đã khởi động Service Tasks: $(date '+%d-%m-%Y %H:%M:%S')"
       pm2 list
) &

# Dùng pm2-runtime để chạy các task còn lại với cấu hình ecosystem
pm2-runtime src/scripts/run_server/ecosystem.config.js
