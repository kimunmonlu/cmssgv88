module.exports = {
       GAME_TYPE: {
              LIVE_CASINO: "LIVE_CASINO",
              LIVE_CASINO_PREMIUM: "LIVE_CASINO_PREMIUM",
              SPORT_BOOK: "SPORT_BOOK",
              VIRTUAL_SPORT: "VIRTUAL_SPORT",
              SLOT: "SLOT",
              POKER: "POKER",
              LOTTERY: "LOTTERY",
              P2P: "P2P",
              FISHING: "FISHING",
              COCK_FIGHTING: "COCK_FIGHTING",
              BONUS: "BONUS",
              OTHER: "OTHER",
              FISH:'FISH',
              RNG:'RNG',
              LIVE:'LIVE',
              SPORTS:'SPORTS',
              PVP:'PVP'
       },
       CURRENCY_ENUM: {
              IDR: "IDR",
              IDR2: "IDR2",
              VND: "VND",
              VND2: "VND2",
              CNY: "CNY",
              VNDK:"VNDK"

       },
       CURRENCY_RATE: {
              IDR: 1,
              IDR2: 1000,
              VND: 1,
              VND2: 1000,
              CNY: 1,
       },
       STATUS_ENUM: {
              ACTIVATED: "ACTIVATED",
              DEACTIVATED: "DEACTIVATED",
              MAINTAINED: "MAINTAINED",
       },
       IS_MAINTERNACE: {
              TRUE: true,
              FALSE: false,
       },
       IS_HOT: {
              TRUE: true,
              FALSE: false,
       },
       BET_ACTION_ENUM: {
              BET: "BET", // Đặt cược
              SETTLED: "SETTLED", // Hoàn tất
              CANCEL: "CANCEL", // Hủy cược
              ROLLBACK: "ROLLBACK", // hoàn cược
              BONUS: "BONUS", // Bonus
              JACKPOT: "JACKPOT", // Jackpot
              PROMO: "PROMO", // Khuyến mãi
       },
};
