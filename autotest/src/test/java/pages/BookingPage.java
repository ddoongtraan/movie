package pages;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.options.AriaRole;

import base.BaseTest;

public class BookingPage {
    private final Page page;

    public BookingPage(Page page) {
        this.page = page;
    }

    public void gotoMovie(String movieId) {
        page.navigate(BaseTest.BASE_URL + "/booking/" + movieId, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
    }

    public void selectShowtime(String time) {
        Locator tomorrow = page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName(java.util.regex.Pattern.compile("Ngày mai")));
        assertThat(tomorrow).isVisible(
            new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
        String date = java.time.LocalDate.now().plusDays(1).toString();
        com.microsoft.playwright.Response response = page.waitForResponse(
            result -> result.url().contains("/api/showtimes") && result.url().contains("date=" + date),
            new Page.WaitForResponseOptions().setTimeout(30000), () -> tomorrow.click());
        org.junit.Assert.assertEquals("Showtimes API must succeed for " + date, 200, response.status());
        Locator showtime = page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName(time).setExact(true));
        assertThat(showtime).isEnabled();
        showtime.click();
        clearSeats();
    }

    public void toggleSeat(String seatCode) {
        page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Ghế " + seatCode).setExact(true)).click();
    }

    public void clearSeats() {
        Locator selected = page.locator("button[aria-label^='Ghế '][aria-pressed='true']");
        while (selected.count() > 0) selected.first().click();
    }

    public void selectFreeSeats(int count) {
        clearSeats();
        Locator free = page.locator("button[aria-label^='Ghế ']:not([disabled])[aria-pressed='false']");
        assertThat(free.first()).isVisible();
        for (int i = 0; i < count; i++) free.first().click();
    }

    public void applyVoucher(String code) {
        page.getByLabel("Mã voucher").fill(code);
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Áp dụng")).click();
    }

    public void expectTotal(String formattedAmount) {
        assertThat(page.getByText(formattedAmount).first()).isVisible();
    }

    public Locator continueButton() {
        return page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Tiếp tục thanh toán"));
    }
}