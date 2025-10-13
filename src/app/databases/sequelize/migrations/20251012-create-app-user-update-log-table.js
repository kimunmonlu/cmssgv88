'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('app_user_update_log', {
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
      field_name: {
        type: Sequelize.STRING(50),
        allowNull: false,
        comment: 'Name of the field that was updated (e.g., phone, email, name, username, etc.)'
      },
      old_value: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Old value before update'
      },
      new_value: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'New value after update'
      },
      updated_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'ID of user who made the update (could be self or admin)'
      },
      updated_by_type: {
        type: Sequelize.ENUM('app', 'cms', 'agent'),
        allowNull: false,
        defaultValue: 'app',
        comment: 'Type of user who made the update'
      },
      ip: {
        type: Sequelize.STRING(45),
        allowNull: true,
        comment: 'IP address (IPv4 or IPv6)'
      },
      user_agent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Full user agent string'
      },
      note: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Additional notes or reason for update'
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
    await queryInterface.addIndex('app_user_update_log', ['uid'], {
      name: 'idx_user_update_log_uid'
    });

    await queryInterface.addIndex('app_user_update_log', ['field_name'], {
      name: 'idx_user_update_log_field_name'
    });

    await queryInterface.addIndex('app_user_update_log', ['updated_by'], {
      name: 'idx_user_update_log_updated_by'
    });

    await queryInterface.addIndex('app_user_update_log', ['updated_by_type'], {
      name: 'idx_user_update_log_updated_by_type'
    });

    await queryInterface.addIndex('app_user_update_log', ['createdAt'], {
      name: 'idx_user_update_log_created_at'
    });

    await queryInterface.addIndex('app_user_update_log', ['uid', 'field_name'], {
      name: 'idx_user_update_log_uid_field'
    });

    // Add foreign key constraint
    await queryInterface.addConstraint('app_user_update_log', {
      fields: ['uid'],
      type: 'foreign key',
      name: 'fk_user_update_log_uid',
      references: {
        table: 'app_users',
        field: 'id'
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('app_user_update_log');
  }
};

