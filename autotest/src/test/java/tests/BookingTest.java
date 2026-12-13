package tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

import java.util.regex.Pattern;

import org.junit.Test;

import base.BaseTest;
import pages.BookingPage;

public class BookingTest extends BaseTest {

    @Test
    public void book01_openBookingFromHome() {
        page.navigate(BASE_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        page.getByText("Chọn suất chiếu").first().click();
        assertThat(page).hasURL(Pattern.compile(".*/booking/dune-part-two"));
    }

    @Test
    public void book07_fourSeatsTotal380000() {
        BookingPage booking = new BookingPage(page);
        booking.gotoMovie("dune-part-two");
        booking.selectShowtime("18:30");
        booking.selectFreeSeats(4);
        booking.expectTotal("380.000đ");
    }

    @Test
    public void book10_continueDisabledWithoutSeat() {
        BookingPage booking = new BookingPage(page);
        booking.gotoMovie("dune-part-two");
        booking.selectShowtime("18:30");
        assertThat(booking.continueButton()).isDisabled();
    }

    @Test
    public void book18_unknownMovieShowsNotFound() {
        page.navigate(BASE_URL + "/booking/phim-khong-ton-tai", new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.getByText(Pattern.compile("không tìm thấy", Pattern.CASE_INSENSITIVE)).first())
            .isVisible(new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
    }
}