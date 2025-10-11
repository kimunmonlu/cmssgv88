'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('app_log_login', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      uid: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'User ID from app_users table'
      },
      ip: {
        type: Sequelize.STRING(45),
        allowNull: true,
        comment: 'IP address (IPv4 or IPv6)'
      },
      os: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Operating system'
      },
      browser: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Browser name'
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Full user agent string'
      },
       device: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Full user agent string'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      },
      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true
      }
    }, {
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci'
    });

    // Add indexes
    await queryInterface.addIndex('app_log_login', ['uid'], {
      name: 'idx_log_login_uid'
    });

    await queryInterface.addIndex('app_log_login', ['ip'], {
      name: 'idx_log_login_ip'
    });

    await queryInterface.addIndex('app_log_login', ['createdAt'], {
      name: 'idx_log_login_created_at'
    });

    // Add foreign key constraint
    await queryInterface.addConstraint('app_log_login', {
      fields: ['uid'],
      type: 'foreign key',
      name: 'fk_log_login_uid',
      references: {
        table: 'app_users',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('app_log_login');
  }
};

