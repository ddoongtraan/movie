package suites;

import org.junit.runner.RunWith;
import org.junit.runners.Suite;
import tests.*;

/** All 102 cases in 17 groups. VCH-01/04 use temporary promotions. */
@RunWith(org.junit.experimental.categories.Categories.class)
@org.junit.experimental.categories.Categories.IncludeCategory(base.CoreCase.class)
@Suite.SuiteClasses({
    HomeExcelTest.class, SearchExcelTest.class, TrailerExcelTest.class,
    BookingExcelTest.class, VoucherExcelTest.class,
    PaymentExcelTest.class, AdminAuthExcelTest.class, DashboardExcelTest.class, MovieExcelTest.class, ShowtimeExcelTest.class, CinemaExcelTest.class,
    UserExcelTest.class, AdminBookingExcelTest.class, PromotionExcelTest.class,
    ApiExcelTest.class, SecurityExcelTest.class, NonFunctionalExcelTest.class
})
public class CoreTestSuite {}
