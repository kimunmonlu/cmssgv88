# ==== V1 ====

# FROM node:18-alpine

# WORKDIR /usr/src/app

# COPY package*.json ./
# RUN npm install -g npm pm2
# RUN npm install

# COPY . .

# # Cài bash + tzdata để hỗ trợ múi giờ
# RUN apk add --no-cache bash tzdata

# # Set timezone Việt Nam
# ENV TZ=Asia/Ho_Chi_Minh

# # Make script executable
# RUN chmod +x ./src/scripts/run_server/prod.sh

# # Run script
# CMD ["./src/scripts/run_server/prod.sh"]

# ==== V2 ====
FROM node:18-alpine

# Cài sẵn bash + tzdata trong 1 RUN duy nhất để giảm số layer
RUN apk add --no-cache bash tzdata && \
    cp /usr/share/zoneinfo/Asia/Ho_Chi_Minh /etc/localtime && \
    echo "Asia/Ho_Chi_Minh" > /etc/timezone

ENV TZ=Asia/Ho_Chi_Minh

WORKDIR /usr/src/app

# Copy riêng package để tận dụng cache tốt hơn
COPY package*.json ./

# Cài npm & pm2 trước (global) - có thể cache được
RUN npm install -g npm pm2

# Cài dependencies dự án (nên dùng --omit=dev trong production)
RUN npm install --omit=dev

# Copy phần còn lại
COPY . .

# Cấp quyền script 1 lần
RUN chmod +x ./src/scripts/run_server/prod.sh

CMD ["./src/scripts/run_server/prod.sh"]
