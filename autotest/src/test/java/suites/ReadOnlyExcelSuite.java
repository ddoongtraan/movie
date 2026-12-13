package suites;

import org.junit.runner.RunWith;
import org.junit.runners.Suite;
import org.junit.experimental.categories.Categories;
import base.IsolatedData;
import tests.*;

/** New live-site cases only; no promotion fixtures, uploads or confirmed payments. */
@RunWith(Categories.class)
@Categories.ExcludeCategory({IsolatedData.class, base.CoreCase.class})
@Suite.SuiteClasses({
    HomeExcelTest.class, SearchExcelTest.class, TrailerExcelTest.class, BookingExcelTest.class,
    VoucherExcelTest.class, PaymentExcelTest.class, AdminAuthExcelTest.class,
    DashboardExcelTest.class, MovieExcelTest.class, ShowtimeExcelTest.class, CinemaExcelTest.class,
    UserExcelTest.class, AdminBookingExcelTest.class, PromotionExcelTest.class,
    ApiExcelTest.class, SecurityExcelTest.class, NonFunctionalExcelTest.class
})
public class ReadOnlyExcelSuite {}
