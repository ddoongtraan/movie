# Kết quả kiểm tra Java autotest ngày 13/12/2026

Project dùng JDK 21, Maven, Playwright Java và JUnit 4. Có 102 ca có code thuộc 17 nhóm; 70 ID trong Excel chưa tự động hóa. Mapping từng ID: TESTCASE_MAPPING.csv.

Toàn bộ 33 file Java biên dịch thành công. Suite readonly chạy 81 ca trong lượt đầu; sau đó các ca bị ảnh hưởng được chạy lại khi sửa test. Hai ca BOOK-02 và BOOK-12 chạy lại cuối cùng đều Pass, Maven BUILD SUCCESS (2/2).

Bảng kết quả mới nhất lấy bản ghi cuối theo từng ID từ nhiều lượt chạy, không phải kết quả của một lượt chạy duy nhất:

- Blocked: 40
- Chưa tự động hóa: 70
- Fail: 14
- Pass: 48

Các ca chưa khớp kỳ vọng Excel gồm bộ chọn rạp, tìm theo thể loại, đăng nhập khách từ header, đóng trailer bằng nền, xóa lựa chọn ghế khi đổi suất, phản hồi mã voucher không tồn tại/rỗng và đăng nhập admin. API đăng nhập admin trả 404 trong lượt kiểm tra. Các phép đo NFR vượt giới hạn trên máy/mạng hiện tại; đây là quan sát phía client, không tách riêng thời gian server. WebKit chưa hiển thị danh sách phim trong 15 giây.

Blocked gồm thiếu tài khoản admin, dữ liệu phim nổi bật/trailer, voucher còn hiệu lực hoặc ghế đã bán và môi trường local riêng cho SEC-01. Không coi Blocked là Pass.

Báo cáo chi tiết trên máy: target/surefire-reports; lịch sử kết quả: target/excel-run-results.csv. File CSV xuất mới nhất: outputs/vnua-autotest-20261213/KET_QUA_TEST_MOI_NHAT.csv. Xem HUONG_DAN_ECLIPSE.md để chạy lại.
