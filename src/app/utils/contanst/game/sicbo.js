module.exports = {
       DOOR_ENUM: {
              // ===== Cược Tài/Xỉu =====
              SMALL: "small", // Cược Xỉu (4–10)
              BIG: "big", // Cược Tài (11–17)

              // // ===== Chẵn/Lẻ =====
              // EVEN: "even", // Cược Chẵn
              // ODD: "odd", // Cược Lẻ

              // ===== Tổng điểm 4–17 =====
              SUM_4: "sum_4", // Cược tổng 4
              SUM_5: "sum_5", // Cược tổng 5
              SUM_6: "sum_6", // Cược tổng 6
              SUM_7: "sum_7", // Cược tổng 7
              SUM_8: "sum_8", // Cược tổng 8
              SUM_9: "sum_9", // Cược tổng 9
              SUM_10: "sum_10", // Cược tổng 10
              SUM_11: "sum_11", // Cược tổng 11
              SUM_12: "sum_12", // Cược tổng 12
              SUM_13: "sum_13", // Cược tổng 13
              SUM_14: "sum_14", // Cược tổng 14
              SUM_15: "sum_15", // Cược tổng 15
              SUM_16: "sum_16", // Cược tổng 16
              SUM_17: "sum_17", // Cược tổng 17

              // ===== Triple =====
              TRIPLE_ANY: "triple_any", // Bất kỳ bộ ba
              TRIPLE_1: "triple_1", // Bộ ba 1
              TRIPLE_2: "triple_2", // Bộ ba 2
              TRIPLE_3: "triple_3", // Bộ ba 3
              TRIPLE_4: "triple_4", // Bộ ba 4
              TRIPLE_5: "triple_5", // Bộ ba 5
              TRIPLE_6: "triple_6", // Bộ ba 6

              // ===== Double =====
              DOUBLE_1: "double_1", // Bộ đôi 1
              DOUBLE_2: "double_2", // Bộ đôi 2
              DOUBLE_3: "double_3", // Bộ đôi 3
              DOUBLE_4: "double_4", // Bộ đôi 4
              DOUBLE_5: "double_5", // Bộ đôi 5
              DOUBLE_6: "double_6", // Bộ đôi 6

              // ===== Single =====
              SINGLE_1: "single_1", // Cược số 1
              SINGLE_2: "single_2", // Cược số 2
              SINGLE_3: "single_3", // Cược số 3
              SINGLE_4: "single_4", // Cược số 4
              SINGLE_5: "single_5", // Cược số 5
              SINGLE_6: "single_6", // Cược số 6

              // ===== Pair =====
              PAIR_1_2: "pair_1_2", // Cặp số 1-2
              PAIR_1_3: "pair_1_3", // Cặp số 1-3
              PAIR_1_4: "pair_1_4", // Cặp số 1-4
              PAIR_1_5: "pair_1_5", // Cặp số 1-5
              PAIR_1_6: "pair_1_6", // Cặp số 1-6
              PAIR_2_3: "pair_2_3", // Cặp số 2-3
              PAIR_2_4: "pair_2_4", // Cặp số 2-4
              PAIR_2_5: "pair_2_5", // Cặp số 2-5
              PAIR_2_6: "pair_2_6", // Cặp số 2-6
              PAIR_3_4: "pair_3_4", // Cặp số 3-4
              PAIR_3_5: "pair_3_5", // Cặp số 3-5
              PAIR_3_6: "pair_3_6", // Cặp số 3-6
              PAIR_4_5: "pair_4_5", // Cặp số 4-5
              PAIR_4_6: "pair_4_6", // Cặp số 4-6
              PAIR_5_6: "pair_5_6", // Cặp số 5-6
       },
       RESULT_TEXT_ENUM: {
              SMALL: "small",
              BIG: "big",
       },
       STATE_ENUM: {
              START_BET: "start_bet", // 30s
              STOP_BET: "stop_bet", // 0s
              REFURN_BET: "refurn_bet", // 0s
              WAIT_RESULT: "wait_result", //chờ kết quả
              FINISH: "finish", // 0s
       },
};
