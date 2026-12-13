package suites;

import org.junit.runner.RunWith;
import org.junit.runners.Suite;
import tests.*;

/** Core 20 cases plus the new Excel-mapped cases. Legacy VoucherTest creates temporary promotions. */
@RunWith(Suite.class)
@Suite.SuiteClasses({
    HomeTest.class, HomeExcelTest.class, SearchExcelTest.class, TrailerExcelTest.class,
    BookingTest.class, BookingExcelTest.class, VoucherTest.class, VoucherExcelTest.class,
    PaymentExcelTest.class, AdminLoginTest.class, AdminAuthExcelTest.class, AdminAreaTest.class,
    DashboardExcelTest.class, MovieExcelTest.class, ShowtimeExcelTest.class, CinemaExcelTest.class,
    UserExcelTest.class, AdminBookingExcelTest.class, PromotionExcelTest.class,
    ApiTest.class, ApiExcelTest.class, SecurityExcelTest.class, NonFunctionalExcelTest.class
})
public class ExcelTestSuite {}
