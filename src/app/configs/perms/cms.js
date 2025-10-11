module.exports = [
       /*** DASHBOARD ***/
       {
              name: "Xem thống kê hệ thống",
              position: "view_cms_dashboard",
       },

       /*** USER ***/
       {
              name: "Xem biến động số dư người dùng",
              position: "view_app_user_balance_fluct",
       },
       {
              name: "Lấy danh sách người dùng",
              position: "view_app_user_list",
       },
       {
              name: "Xem thông tin người dùng",
              position: "view_app_user_info",
       },
       {
              name: "Xóa người dùng",
              position: "delele_app_user",
       },
       {
              name: "Cập nhật thông tin người dùng",
              position: "update_app_user_info",
       },
       {
              name: "Đổi mật khẩu người dùng",
              position: "change_password_app_user",
       },
       {
              name: "Cập nhật số dư người dùng",
              position: "update_app_user_balance",
       },
       {
              name: "Xem lịch sử tip người dùng",
              position: "view_app_user_tip_history",
       },

       /*** CHUYỂN TIỀN ***/
       {
              name: "Xem danh sách chuyển tiền người dùng",
              position: "view_app_transfer_list",
       },

       /*** ĐẠI LÝ ***/
       {
              name: "Xem danh sách đại lý",
              position: "view_agent_user_list",
       },
       {
              name: "Xem thông tin đại lý",
              position: "view_agent_user_info",
       },
       {
              name: "Cập nhật thông tin đại lý",
              position: "update_agent_user_info",
       },
       {
              name: "Đổi mật khẩu đại lý",
              position: "change_password_agent_user",
       },
       {
              name: "Xóa đại lý",
              position: "delete_agent_user",
       },
       {
              name: "Tạo đại lý",
              position: "create_agent_user",
       },
       {
              name: "Cập nhật hoa hồng, thầu đại lý",
              position: "update_agent_user_config",
       },

       /*** TIN NHẮN ***/
       {
              name: "Lấy danh sách tin nhắn",
              position: "view_app_message_list",
       },
       {
              name: "Xem thông tin tin nhắn",
              position: "view_app_message_info",
       },
       {
              name: "Gửi tin nhắn tới người dùng",
              position: "send_app_message",
       },
       {
              name: "Cập nhật tin nhắn",
              position: "update_app_message",
       },
       {
              name: "Xóa tin nhắn",
              position: "delete_app_message",
       },

       /*** THÔNG BÁO ***/
       {
              name: "Lấy danh sách thông báo",
              position: "view_app_announcement_list",
       },
       {
              name: "Xem thông tin thông báo",
              position: "view_app_announcement_info",
       },
       {
              name: "Gửi thông báo tới người dùng",
              position: "send_app_announcement",
       },
       {
              name: "Cập nhật thông báo",
              position: "update_app_announcement",
       },
       {
              name: "Xóa thông báo",
              position: "delete_app_announcement",
       },

       /*** DEALER ***/
       {
              name: "Xem danh sách delaer",
              position: "view_delear_user_list",
       },
       {
              name: "Xem Biến động số dư Dealer",
              position: "view_delear_user_balance_fluct",
       },

       /*** GAME API ***/
       {
              name: "Xem lịch sử Game API",
              position: "view_cms_game_api_history",
       },
       {
              name: "Xem danh sách game API",
              position: "view_cms_game_api_game_list",
       },
       {
              name: "Cập nhật game API",
              position: "update_cms_game_api_game_list",
       },
       {
              name: "Xóa game API",
              position: "delete_cms_game_api_game_list",
       },
       /*** XÓC ĐĨA  */
       {
              name: "Xem thông tin thông báo người dùng",
              position: "view_cms_xocdia_room_list",
       },
       {
              name: "Tạo phòng xóc đĩa",
              position: "create_cms_xocdia_room",
       },
       {
              name: "Cập nhật thông tin phòng xóc đĩa",
              position: "update_cms_xocdia_room_info",
       },
       {
              name: "Cập nhật Dealer phòng xóc đĩa",
              position: "set_cms_xocdia_room_dealer",
       },
       {
              name: "Cập nhật chủ phòng xóc đĩa",
              position: "set_cms_xocdia_room_owner",
       },
       {
              name: "Cập nhật số dư chủ phòng xóc đĩa",
              position: "set_cms_xocdia_room_owner_balance",
       },
       {
              name: "Xem lịch sử cược xóc đĩa",
              position: "view_cms_xocdia_history_bet",
       },
       {
              name: "Xem danh sách người chơi phòng xóc đĩa",
              position: "view_cms_xocdia_room_user",
       },
       {
              name: "Đặt lại phiên chơi xóc đĩa",
              position: "reset_cms_xocdia_session",
       },
       {
              name: "Mở phòng xóc đĩa",
              position: "set_cms_xocdia_room_open",
       },
       {
              name: "Đóng phòng xóc đĩa",
              position: "set_cms_xocdia_room_close",
       },
       {
              name: "Xem danh sách đăng ký thầu vị",
              position: "view_cms_xocdia_list_contractor_register",
       },
       {
              name: "Xem biến động số dư phòng xóc đĩa",
              position: "view_cms_xocdia_list_balance_fluct_room",
       },
       {
              name: "Xem danh sách cược của thầu vị",
              position: "view_cms_xocdia_list_contractor_bet",
       },
       {
              name: "Xem danh sách phiên chơi xóc đĩa",
              position: "view_cms_xocdia_session_list",
       },
       {
              name: "Hủy cược xóc đĩa",
              position: "cancel_cms_xocdia_session",
       },
       {
              name: "Dừng phiên xóc đĩa",
              position: "manager_stop_cms_xocdia_session",
       },
       {
              name: "Bắt đầu phiên xóc đĩa",
              position: "manager_start_cms_xocdia_session",
       },
       {
              name: "Kết thúc phiên sớm xóc đĩa",
              position: "manager_set_ends_early_cms_xocdia_session",
       },

       /*** SICBO  */
       {
              name: "Xem thông tin thông báo người dùng",
              position: "view_cms_sicbo_room_list",
       },
       {
              name: "Tạo phòng tài xỉu",
              position: "create_cms_sicbo_room",
       },
       {
              name: "Cập nhật thông tin phòng tài xỉu",
              position: "update_cms_sicbo_room_info",
       },
       {
              name: "Cập nhật Dealer phòng tài xỉu",
              position: "set_cms_sicbo_room_dealer",
       },
       {
              name: "Cập nhật chủ phòng tài xỉu",
              position: "set_cms_sicbo_room_owner",
       },
       {
              name: "Cập nhật số dư chủ phòng tài xỉu",
              position: "set_cms_sicbo_room_owner_balance",
       },
       {
              name: "Xem lịch sử cược tài xỉu",
              position: "view_cms_sicbo_history_bet",
       },
       {
              name: "Xem danh sách người chơi phòng tài xỉu",
              position: "view_cms_sicbo_room_user",
       },
       {
              name: "Đặt lại phiên chơi tài xỉu",
              position: "reset_cms_sicbo_session",
       },
       {
              name: "Mở phòng tài xỉu",
              position: "set_cms_sicbo_room_open",
       },
       {
              name: "Đóng phòng tài xỉu",
              position: "set_cms_sicbo_room_close",
       },
       {
              name: "Xem danh sách đăng ký thầu vị",
              position: "view_cms_sicbo_list_contractor_register",
       },
       {
              name: "Xem biến động số dư phòng tài xỉu",
              position: "view_cms_sicbo_list_balance_fluct_room",
       },
       {
              name: "Xem danh sách cược của thầu vị",
              position: "view_cms_sicbo_list_contractor_bet",
       },
       {
              name: "Xem danh sách phiên chơi tài xỉu",
              position: "view_cms_sicbo_session_list",
       },
       {
              name: "Hủy cược tài xỉu",
              position: "cancel_cms_sicbo_session",
       },
       {
              name: "Dừng cược tài xỉu",
              position: "manager_stop_cms_sicbo_session"
       },
       {
              name: "Bắt đầu cược tài xỉu",
              position: "manager_start_cms_sicbo_session"
       },

       /*** PAYMENT ***/
       {
              name: "Xem danh sách nạp tiền",
              position: "view_cms_deposit_list",
       },
       {
              name: "Xem danh sách rút tiền",
              position: "view_cms_withdraw_list",
       },
       {
              name: "Cập nhật đơn rút tiền",
              position: "update_cms_withdraw_order",
       },

       /*** SETTING ***/
       {
              name: "Xem danh sách cấu hình",
              position: "view_cms_setting_list",
       },
       {
              name: "Tạo mới cấu hình",
              position: "create_cms_setting",
       },
       {
              name: "Cập nhật cấu hình",
              position: "update_cms_setting",
       },
       {
              name: "Xóa cấu hình",
              position: "delete_cms_setting",
       },

       /*** PERMISSION ***/
       {
              name: "Xem danh quản trị viên",
              position: "view_cms_user_list",
       },
       {
              name: "Tạo mới quản trị viên",
              position: "create_cms_user",
       },
       {
              name: "Cập nhật thông tin quản trị viên",
              position: "update_cms_user",
       },
       {
              name: "Đổi mật khẩu quản trị viên",
              position: "change_password_cms_user",
       },
       {
              name: "Cập nhật quyền hạn quản trị viên",
              position: "update_cms_user_permission",
       },


       /*** REFUND BET ***/
       {
              name: "Xem danh sách hoàn trả cược người dùng",
              position: "view_refund_bet_user_list",
       },
       {
              name: "Xem cấu hình hoàn trả cược người dùng",
              position: "view_refund_bet_user_config",
       },
       {
              name: "Cập nhật cấu hình hoàn trả cược người dùng",
              position: "update_refund_bet_user_config",
       },
       {
              name: "Xem danh sách hoàn trả cược đại lý",
              position: "view_refund_bet_agent_list",
       },
       {
              name: "Xem cấu hình hoàn trả cược đại lý",
              position: "view_refund_bet_agent_config",
       },
       {
              name: "Cập nhật cấu hình hoàn trả cược đại lý",
              position: "update_refund_bet_agent_config",
       },

       /*** EVENT ***/
       //=== FIRST DEPOSIT ===//
       {
              name: "Xem danh sách đăng ký sự kiện nạp lần đầu",
              position: "view_cms_event_first_deposit_list",
       },
       {
              name: "Xem cấu hình sự kiện nạp lần đầu",
              position: "view_cms_event_first_deposit_config",
       },
       {
              name: "Cập nhật cấu hình sự kiện nạp lần đầu",
              position: "update_cms_event_first_deposit_config",
       },
       //=== MILESTONE DEPOSIT ===//
       {
              name: "Xem danh sách đăng ký sự kiện mốc nạp",
              position: "view_cms_event_milestone_deposit_list",
       },
];
