# Machine Signal Sicbo - Hướng dẫn sử dụng

## Tổng quan
Hệ thống Machine Signal cho game Sicbo cho phép dealer điều khiển game thông qua các phím số trên bàn phím phụ.

## Các phím điều khiển

### Phím 0: Bắt đầu/Xác nhận
- **Khi ở trạng thái FINISH/STOP_BET**: Bắt đầu phiên mới
- **Khi ở trạng thái WAIT_RESULT và có đủ 3 kết quả**: Xác nhận kết quả và trả thưởng

### Phím 1-6: Nhập kết quả xúc xắc
- Nhập 3 kết quả tương ứng với 3 mặt xúc xắc
- Chỉ hoạt động khi ở trạng thái WAIT_RESULT
- Hệ thống sẽ hiển thị kết quả đang nhập cho dealer

### Phím 7: Xóa kết quả
- Xóa kết quả xúc xắc gần nhất
- Có thể bấm liên tiếp để xóa nhiều kết quả
- Chỉ hoạt động khi ở trạng thái WAIT_RESULT

## Luồng hoạt động

### 1. Bắt đầu phiên mới
```
Phím 0 → Tạo phiên mới → Đếm ngược 30s → Chuyển WAIT_RESULT
```

### 2. Nhập kết quả
```
Phím 1-6 → Thêm vào result_set → Hiển thị feedback
Phím 7 → Xóa kết quả gần nhất → Cập nhật hiển thị
```

### 3. Xác nhận kết quả
```
Phím 0 → Lưu kết quả → Tính thưởng → Chuyển FINISH
```

### 4. Bắt đầu lại
```
Phím 0 → Quay lại bước 1
```

## Các trạng thái phòng

- **FINISH**: Kết thúc phiên, sẵn sàng bắt đầu mới
- **BETTING**: Đang đặt cược (30s)
- **STOP_BET**: Dừng đặt cược
- **WAIT_RESULT**: Chờ dealer nhập kết quả

## Cấu trúc dữ liệu

```javascript
ROOM = {
    result_set: [],          // Mảng chứa 3 kết quả xúc xắc
    state: '',              // Trạng thái hiện tại
    session: '',            // Số phiên hiện tại
    // ... các thuộc tính khác
}
```

## Các file chính

- `index.js`: Điều hướng các lệnh phím
- `start_and_confirm_game.js`: Bắt đầu phiên mới
- `set_result_game.js`: Nhập kết quả xúc xắc
- `remove_result_set.js`: Xóa kết quả
- `confirm_result_game.js`: Xác nhận kết quả

## Lưu ý quan trọng

1. **Action Locker**: Mỗi thao tác đều có lock để tránh spam
2. **Transaction**: Các thao tác database đều wrap trong transaction
3. **Validation**: Kiểm tra trạng thái phòng trước khi thực hiện
4. **Broadcast**: Gửi thông báo real-time cho tất cả người chơi
5. **Cache**: Clear cache logs sau khi lưu kết quả

## Xử lý lỗi

- Kiểm tra trạng thái phòng trước mỗi thao tác
- Thông báo rõ ràng cho dealer khi có lỗi
- Lock action để tránh spam phím
- Rollback transaction khi có lỗi database
