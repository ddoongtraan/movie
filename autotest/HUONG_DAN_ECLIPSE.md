# Chạy autotest đối chiếu Excel trong Eclipse

Dùng JDK 21, Maven, Playwright Java 1.49.0 và JUnit 4.13.2. Bộ Excel chứa 172 ID test case riêng biệt. Project có 102 ca có code, bao phủ 17 nhóm. Chưa phải toàn bộ 172 ca đã được tự động hóa hoặc đã đạt.

## Mở và chạy

1. Chọn project trong Eclipse, nhấn F5, sau đó Project > Clean > chọn vnua-automation > Clean.
2. Chuột phải project > Maven > Update Project > OK.
3. Mở src/test/java > suites.
4. Chuột phải ExcelTestSuite.java > Run As > JUnit Test để chạy cả 102 ca.
5. Để chạy riêng phần mới không ghi dữ liệu nghiệp vụ, chạy ReadOnlyExcelSuite.java (81 ca mới). SEC-01 bị loại khỏi suite này vì yêu cầu DB local dùng riêng.
6. Muốn chạy từng nhóm, chuột phải lớp có hậu tố ExcelTest ở package tests > Run As > JUnit Test.

Run > Run Configurations > JUnit > chọn đúng cấu hình > Arguments > VM arguments:

```text
-Dheadless=false
-Dbase.url=https://movie.pfxsoft.com.vn
-Dapi.url=https://movie-api.pfxsoft.com.vn
```

Tab Environment thêm ADMIN_EMAIL và ADMIN_PASSWORD đúng với backend nếu chạy test quản trị. Các ca quản trị mới thiếu mật khẩu cấu hình sẽ báo Skipped trong JUnit, tương ứng Blocked trong CSV. Nếu đã nhập mật khẩu nhưng đăng nhập lỗi thì vẫn Blocked tại bước chuẩn bị, không tính là dashboard/danh sách phim đạt.

Nếu API bị lỗi chứng chỉ, thêm NODE_EXTRA_CA_CERTS=D:\vnua-automation\target\windows-ca.pem. File này do run-tests.ps1 tạo từ kho chứng chỉ Windows.

## Chạy bằng PowerShell

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-tests.ps1 -Suite core
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-tests.ps1 -Suite readonly
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-tests.ps1 -Suite all
```

core chạy 20 ca cũ. readonly chạy 81 ca mới. all chạy 102 ca. Toàn bộ có code là 102 vì có thêm SEC-01 chỉ dành cho API loopback với AUTOTEST_DISPOSABLE=1.

Suite all vẫn chứa hai ca VCH-01/VCH-04 trong VoucherExcelTest: tạo chương trình AUTOTEST có tên duy nhất và tự xóa sau test. Các ca bổ sung không tạo đơn vé, không xác nhận thanh toán, không tải tệp hoặc thay đổi dữ liệu thật. Có chặn request ghi dữ liệu từ trình duyệt trong lớp hỗ trợ.

## Mã Excel và kết quả

TESTCASE_MAPPING.csv đối chiếu toàn bộ 172 ID trong file Excel với lớp/hàm Java. Cột phạm vi ghi rõ những ca chỉ kiểm tra một phần, ví dụ smoke test trình duyệt. 70 ca còn lại chưa có code; không đánh dấu Pass cho các ca này.

Mỗi phương thức có @ExcelCase("ID"). Console in ID khi chạy. Sau lượt chạy, mở target/excel-run-results.csv: có Run ID, mã Excel, lớp, hàm, kết quả, phạm vi và thông báo. File ghi nối tiếp nên lọc theo Run ID mới nhất. Chỉ ca thực sự chạy đạt mới có Pass.

Để tổng hợp kết quả mới nhất theo từng ID, chạy `python summarize-excel-results.py`, rồi mở `target/excel-latest-results.csv`. File tổng hợp có thể lấy kết quả từ nhiều lượt chạy; cột Run ID giữ nguồn của từng ca. Báo cáo stack trace Maven nằm trong `target/surefire-reports`.

JUnit: Failures/Errors là ca không đạt, Skipped là thiếu điều kiện hoặc fixture. CSV phân loại thiếu điều kiện là Blocked. Khi lỗi xảy ra trong AdminSession.ensureLoggedIn, các test quản trị được ghi Blocked.

Không sửa kỳ vọng để làm test xanh khi web thiếu chức năng. Một số mô tả trong Excel là yêu cầu dự kiến: tìm theo thể loại, đổi rạp ở trang chủ/đặt vé, lọc bảng quản trị hoặc đóng trailer khi bấm nền. Nếu chức năng chưa có, test tương ứng có thể Fail đúng theo yêu cầu Excel.

## Điều kiện dữ liệu

- Các ca ghi rõ seed 4 phim, 3 rạp, 10 người dùng, 8 đơn hoặc 481 suất cần bộ dữ liệu tương ứng.
- Ca voucher mới chỉ dùng mã còn hiệu lực/chưa dùng, gọi API xem trước, không tiêu thụ voucher. Thiếu mã phù hợp thì Blocked.
- Ca trailer cần phim nổi bật có hoặc không có MP4 đúng điều kiện; không thay đổi phim nổi bật để tạo fixture.
- Ca ghế đã bán cần suất có ghế đã bán; ca 64 ghế cần suất còn trống toàn bộ. Không đặt vé để tạo điều kiện trên web thật.
- Firefox/WebKit cần cài browser tương ứng trước. Ba ca tương thích chỉ là smoke test các luồng đã nêu ở cột phạm vi, không chứng minh mọi chức năng hoạt động 100%.
- NFR-01 đo một lượt tải trang đầy đủ, giới hạn 3 giây. NFR-02 đo API phía client gồm độ trễ mạng, giới hạn 500 ms. Không dùng số 1,1 giây/85 ms có sẵn trong Excel làm kết quả đo thực tế.
- Các ca CRUD, upload, thanh toán thật, trạng thái voucher USED/RESERVED, tranh chấp ghế cần DB test riêng. Google login cần tài khoản/token hợp lệ. Chưa có code cho 70 ca này; xem mapping thay vì xem kết quả cũ trong Excel là bằng chứng.

## Nhóm đã có code

| Nhóm | Số ca có code | Lớp Java |
|---|---:|---|
| HOME | 12 | HomeExcelTest |
| SRCH | 7 | SearchExcelTest |
| TRL | 5 | TrailerExcelTest |
| BOOK | 16 | BookingExcelTest |
| VCH | 9 | VoucherExcelTest |
| PAY | 5 | PaymentExcelTest |
| AUTHA | 4 | AdminAuthExcelTest |
| DASH | 5 | DashboardExcelTest |
| MOV | 2 | MovieExcelTest |
| SHOW | 5 | ShowtimeExcelTest |
| CIN | 3 | CinemaExcelTest |
| USR | 2 | UserExcelTest |
| ADBK | 4 | AdminBookingExcelTest |
| PROMO | 3 | PromotionExcelTest |
| API | 9 | ApiExcelTest |
| SEC | 4 | SecurityExcelTest |
| NFR | 7 | NonFunctionalExcelTest |

Đã gom thành 17 lớp theo nhóm. CoreTestSuite chạy 20 ca ban đầu, ReadOnlyExcelSuite chạy 81 ca bổ sung, ExcelTestSuite chạy đủ 102 ca. Tên lớp cũ trong lịch sử JUnit thuộc các lượt chạy trước.
