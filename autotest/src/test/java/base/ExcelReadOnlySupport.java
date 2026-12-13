package base;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import static org.junit.Assert.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.text.NumberFormat;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.Before;
import org.junit.After;
import org.junit.Assume;
import com.google.gson.*;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.*;
import pages.BookingPage;

/** Additional live-site tests: catalog reads, voucher quotes and unconfirmed payment UI only. */
public abstract class ExcelReadOnlySupport extends BaseTest {
    protected static final String API_URL = System.getProperty("api.url", "https://movie-api.pfxsoft.com.vn");
    private final AtomicBoolean blockedWrite = new AtomicBoolean();
    @Before public void blockBusinessWrites() {
        page.route(Pattern.compile(".*/api/(movies|cinemas|showtimes|users|bookings|promotions|vouchers)(/.*)?(\\?.*)?"), route -> {
            String method = route.request().method();
            boolean quote = route.request().url().split("\\?")[0].endsWith("/api/vouchers/preview") && method.equals("POST");
            if (method.equals("GET") || method.equals("HEAD") || method.equals("OPTIONS") || quote) route.resume();
            else { blockedWrite.set(true); route.abort(); }
        });
    }
    @After public void verifyNoBusinessWrites() {
        assertFalse("Read-only test attempted a business-data write; request was blocked", blockedWrite.get());
    }
    protected void navigate(String path) {
        page.navigate(BASE_URL + path, new Page.NavigateOptions().setWaitUntil(WaitUntilState.DOMCONTENTLOADED));
    }
    protected void home() {
        navigate("/");
        assertThat(cards().first()).isVisible(new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
    }
    protected Locator cards() { return page.getByTestId("movie-card"); }
    protected Locator button(String name) {
        return page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName(name).setExact(true));
    }
    /** Escapes literals using syntax shared by Java and the browser's JavaScript regex engine. */
    protected static String regexLiteral(String text) {
        StringBuilder result=new StringBuilder();
        for(char c:text.toCharArray()){if("\\.^$|?*+()[]{}".indexOf(c)>=0)result.append('\\');result.append(c);}
        return result.toString();
    }
    protected Locator search() {
        button("Tìm kiếm").click();
        return page.getByTestId("movie-search");
    }
    protected JsonObject getJson(String path) {
        APIResponse response = page.request().get(API_URL + path);
        assertEquals("GET " + path + ": " + response.text(), 200, response.status());
        return JsonParser.parseString(response.text()).getAsJsonObject();
    }
    protected JsonArray list(String path) { return getJson(path).getAsJsonArray("data"); }
    protected JsonObject featured() {
        JsonElement data=getJson("/api/movies/featured").get("data");
        return data==null||data.isJsonNull()?null:data.getAsJsonObject();
    }
    protected BookingPage booking() {
        BookingPage b = new BookingPage(page);
        b.gotoMovie("dune-part-two"); b.selectShowtime("18:30");
        return b;
    }
    protected Locator seats() { return page.locator("button[aria-label^='Ghế ']"); }
    protected Locator selectedSeats() { return page.locator("button[aria-label^='Ghế '][aria-pressed='true']"); }
    protected Locator freeSeats() { return page.locator("button[aria-label^='Ghế ']:not([disabled])[aria-pressed='false']"); }
    protected static String money(long amount) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(amount) + "đ";
    }
    protected void informationModal() {
        BookingPage b=booking(); b.selectFreeSeats(1); b.continueButton().click();
        assertThat(page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Đăng nhập để thanh toán"))).isVisible();
    }
    protected void qrModal() {
        informationModal();
        page.getByLabel("Họ và tên").fill("Automation Read Only");
        page.getByLabel("Email nhận vé").fill("automation-observe@example.invalid");
        page.getByTestId("login-continue").click();
        assertThat(page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Quét mã để thanh toán"))).isVisible();
    }
    protected JsonObject offer(String type, int minSeats, int discount) {
        for (JsonElement element:list("/api/promotions/active")) {
            JsonObject o=element.getAsJsonObject();
            if (o.get("discountType").getAsString().equals(type) && o.get("minSeats").getAsInt()==minSeats
                && (discount<0 || o.get("discountValue").getAsInt()==discount)
                && o.has("sampleCode") && !o.get("sampleCode").isJsonNull() && o.get("remaining").getAsInt()>0) return o;
        }
        Assume.assumeTrue("Missing active voucher fixture: " + type + ", minSeats=" + minSeats + ", value=" + discount, false);
        throw new IllegalStateException();
    }
    protected APIResponse quote(String code, Object count) {
        return page.request().post(API_URL + "/api/vouchers/preview", RequestOptions.create().setData(Map.of("code",code,"seats",count)));
    }
    protected void noHorizontalOverflow() {
        assertEquals("Page overflows horizontally", Boolean.TRUE,
            page.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth + 1"));
    }
    protected void chooseDay(LocalDate date) {
        int offset=(int)java.time.temporal.ChronoUnit.DAYS.between(LocalDate.now(),date);
        Locator day=page.locator("button:has(> b)").nth(offset);

        Response response=page.waitForResponse(r -> r.url().contains("/api/showtimes") && r.url().contains("date="+date),
            new Page.WaitForResponseOptions().setTimeout(30000),day::click);
        assertEquals("Showtime response",200,response.status());
        assertEquals("Selected date input",date.toString(),page.locator("input[type='date']").inputValue());
    }
}
