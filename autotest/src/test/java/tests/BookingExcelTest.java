package tests;

import java.util.*;
import java.time.LocalDate;
import base.AdminSession;
import com.microsoft.playwright.options.RequestOptions;

import base.*;
import pages.BookingPage;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.regex.Pattern;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;

public class BookingExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("BOOK-02") public void BOOK_02_sevenConsecutiveDays() {
        booking();Locator days=page.locator("button:has(> b)");
        assertThat(days).hasCount(7);
        for(int i=0;i<7;i++){
            LocalDate expectedDate=LocalDate.now().plusDays(i);
            String expected=(String)page.evaluate("iso => new Date(iso+'T12:00:00').toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})",expectedDate.toString());
            assertEquals("Calendar date at offset "+i,expected,days.nth(i).locator("b").innerText());
        }
    }
    @Test @ExcelCase("BOOK-03") public void BOOK_03_fiveDefaultTimes() {
        booking();assertThat(page.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName(Pattern.compile("^\\d{2}:\\d{2}$")))).hasCount(5);
        for(String time:new String[]{"10:15","13:00","15:45","18:30","21:15"})assertThat(button(time)).isVisible();
    }
    @Test @ExcelCase("BOOK-05") public void BOOK_05_sixtyFourSeatLabels() {
        booking();assertThat(seats()).hasCount(64);
        for(char row='A';row<='H';row++)for(int n=1;n<=8;n++)assertThat(page.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName("Ghế "+row+n).setExact(true))).hasCount(1);
        for(String label:new String[]{"● Trống","● Đang chọn","● Đã bán"})assertThat(page.getByText(label,new Page.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("BOOK-06") public void BOOK_06_oneFreeSeatCosts95000() {
        BookingPage b=booking();b.selectFreeSeats(1);assertThat(selectedSeats()).hasCount(1);b.expectTotal("95.000đ");
    }
    @Test @ExcelCase("BOOK-08") public void BOOK_08_deselectSeat() {
        BookingPage b=booking();b.selectFreeSeats(1);selectedSeats().first().click();
        assertThat(selectedSeats()).hasCount(0);b.expectTotal("0đ");assertThat(b.continueButton()).isDisabled();
    }
    @Test @ExcelCase("BOOK-09") public void BOOK_09_soldSeatsCannotBeSelected() {
        booking();Locator sold=page.locator("button[aria-label^='Ghế '][disabled]");
        Assume.assumeTrue("Tomorrow 18:30 needs at least one sold seat",sold.count()>0);
        for(Locator seat:sold.all()){assertThat(seat).isDisabled();assertThat(seat).hasAttribute("aria-pressed","false");}
    }
    @Test @ExcelCase("BOOK-11") public void BOOK_11_changingTimeClearsSelection() {
        BookingPage b=booking();b.selectFreeSeats(1);button("13:00").click();
        assertThat(selectedSeats()).hasCount(0);b.expectTotal("0đ");
    }
    @Test @ExcelCase("BOOK-12") public void BOOK_12_changingDateReloadsShowtimes() {
        booking();chooseDay(LocalDate.now().plusDays(2));assertThat(seats()).hasCount(64);
        assertEquals(LocalDate.now().plusDays(2).toString(),page.locator("input[type='date']").inputValue());
        assertThat(page.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName(Pattern.compile("^\\d{2}:\\d{2}$")))).hasCount(5);
    }
    @Test @ExcelCase("BOOK-13") public void BOOK_13_pastTimesDisabled() {
        new BookingPage(page).gotoMovie("dune-part-two");
        assertThat(button("10:15")).isVisible();int checked=0;
        for(String time:new String[]{"10:15","13:00","15:45","18:30","21:15"})if(!LocalTime.parse(time).isAfter(LocalTime.now())){assertThat(button(time)).isDisabled();checked++;}
        Assume.assumeTrue("Run after the first showtime to check disabled past times",checked>0);
    }
    @Test @ExcelCase("BOOK-14") public void BOOK_14_changeCinemaOnBookingPage() {
        booking();Locator cinema=page.getByRole(AriaRole.COMBOBOX);assertThat(cinema).isVisible();
        assertThat(cinema.locator("option")).containsText(new String[]{"Landmark 81","Quận 1"});
    }
    @Test @ExcelCase("BOOK-15") public void BOOK_15_selectAllFreeSeats() {
        BookingPage b=booking();Assume.assumeTrue("This case requires all 64 seats to be free",freeSeats().count()==64);
        b.selectFreeSeats(64);assertThat(selectedSeats()).hasCount(64);b.expectTotal("6.080.000đ");
    }
    @Test @ExcelCase("BOOK-17") public void BOOK_17_backToExplore() {
        booking();page.getByRole(AriaRole.LINK,new Page.GetByRoleOptions().setName("Quay lại khám phá")).click();
        assertThat(page).hasURL(BASE_URL.replaceAll("/+$","")+"/");assertThat(cards()).hasCount(4);
    }


    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("BOOK-01")
    public void book01_openBookingFromHome() {
        page.navigate(BASE_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        page.getByText("Chọn suất chiếu").first().click();
        assertThat(page).hasURL(Pattern.compile(".*/booking/dune-part-two"));
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("BOOK-07")
    public void book07_fourSeatsTotal380000() {
        BookingPage booking = new BookingPage(page);
        booking.gotoMovie("dune-part-two");
        booking.selectShowtime("18:30");
        booking.selectFreeSeats(4);
        booking.expectTotal("380.000đ");
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("BOOK-10")
    public void book10_continueDisabledWithoutSeat() {
        BookingPage booking = new BookingPage(page);
        booking.gotoMovie("dune-part-two");
        booking.selectShowtime("18:30");
        assertThat(booking.continueButton()).isDisabled();
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("BOOK-18")
    public void book18_unknownMovieShowsNotFound() {
        page.navigate(BASE_URL + "/booking/phim-khong-ton-tai", new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.getByText(Pattern.compile("không tìm thấy", Pattern.CASE_INSENSITIVE)).first())
            .isVisible(new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
    }
}
