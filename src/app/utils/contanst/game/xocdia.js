module.exports = {
       DOOR_ENUM: {
              EVEN: "even",
              EVEN_LOW: "even_low",
              EVEN_HIGH: "even_high",
              ODD: "odd",
              ODD_LOW: "odd_low",
              ODD_HIGH: "odd_high",
              RED3: "red3",
              RED4: "red4",
              WHITE3: "white3",
              WHITE4: "white4",
       },
       RESULT_TEXT_ENUM: {
              EVEN: "even",
              ODD: "odd",
       },
       RESULT_FACE_ENUM: {
              DOUBLE: "double",
              RED3: "red3",
              RED4: "red4",
              WHITE3: "white3",
              WHITE4: "white4",
       },
       STATE_ENUM: {
              START_NORMAL_BET: "start_normal_bet", // 30s
              START_BIG_BET: "start_big_bet", // 15s
              STOP_BET_NORMAL: "stop_bet_normal", // 0s
              STOP_BET_BIG: "stop_bet_big", // 0s
              REFURN_BET: "refurn_bet", // 0s
              WAIT_RESULT: "wait_result", //
              FINISH: "finish", // 0s
       },
};
