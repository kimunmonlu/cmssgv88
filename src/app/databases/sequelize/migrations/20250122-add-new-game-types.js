'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Thêm 5 game types mới vào ENUM của cột game_type trong bảng game_api_game_lists
    await queryInterface.sequelize.query(`
      ALTER TABLE game_api_game_lists
      MODIFY COLUMN game_type ENUM(
        'LIVE_CASINO',
        'LIVE_CASINO_PREMIUM',
        'SPORT_BOOK',
        'VIRTUAL_SPORT',
        'SLOT',
        'POKER',
        'LOTTERY',
        'P2P',
        'FISHING',
        'COCK_FIGHTING',
        'BONUS',
        'OTHER',
        'FISH',
        'RNG',
        'LIVE',
        'SPORTS',
        'PVP',
        'LOTT'
      ) NOT NULL;
    `);

    console.log('✅ Successfully added 5 new game types: FISH, RNG, LIVE, SPORTS, PVP');
  },

  down: async (queryInterface, Sequelize) => {
    // Xóa 5 game types mới khỏi ENUM (rollback)
    await queryInterface.sequelize.query(`
      ALTER TABLE game_api_game_lists
      MODIFY COLUMN game_type ENUM(
        'LIVE_CASINO',
        'LIVE_CASINO_PREMIUM',
        'SPORT_BOOK',
        'VIRTUAL_SPORT',
        'SLOT',
        'POKER',
        'LOTTERY',
        'P2P',
        'FISHING',
        'COCK_FIGHTING',
        'BONUS',
        'OTHER'
      ) NOT NULL;
    `);

    console.log('✅ Successfully removed 5 game types: FISH, RNG, LIVE, SPORTS, PVP');
  }
};
