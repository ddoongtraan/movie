package tests;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import java.nio.file.*;
import java.time.LocalDate;
import java.util.regex.Pattern;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.*;
import pages.BookingPage;

public class NonFunctionalExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("NFR-01") public void NFR_01_fullPageLoadUnderThreeSeconds() {
        long start=System.nanoTime();
        page.navigate(BASE_URL,new Page.NavigateOptions().setWaitUntil(WaitUntilState.LOAD).setTimeout(30000));
        long millis=(System.nanoTime()-start)/1_000_000;
        System.out.println("NFR-01 full load: "+millis+" ms (limit 3000 ms)");
        assertTrue("Full page load took "+millis+" ms; Excel limit is 3000 ms",millis<3000);
    }
    @Test @ExcelCase("NFR-02") public void NFR_02_catalogApiUnder500Milliseconds() {
        for(String path:new String[]{"/api/movies","/api/showtimes"}){
            long start=System.nanoTime();APIResponse response=page.request().get(API_URL+path);response.body();
            long millis=(System.nanoTime()-start)/1_000_000;
            System.out.println("NFR-02 "+path+": "+millis+" ms (limit 500 ms)");
            assertEquals(200,response.status());assertTrue(path+" took "+millis+" ms; Excel limit is 500 ms",millis<500);
        }
    }
    private void browserSmoke(String name) {
        try(Playwright engine=Playwright.create()){
            BrowserType type=name.equals("firefox")?engine.firefox():name.equals("webkit")?engine.webkit():engine.chromium();
            Assume.assumeTrue("Install Playwright "+name+" browser first",Files.exists(Path.of(type.executablePath())));
            try(Browser b=type.launch(new BrowserType.LaunchOptions().setHeadless(HEADLESS));
                BrowserContext c=b.newContext(new Browser.NewContextOptions().setViewportSize(1280,900))){
                c.setDefaultTimeout(15000);c.setDefaultNavigationTimeout(30000);Page p=c.newPage();
                p.onPageError(error -> System.err.println("["+name+" page error] "+error));
                p.onRequestFailed(request -> System.err.println("["+name+" request failed] "+request.url()+": "+request.failure()));
                p.navigate(BASE_URL,new Page.NavigateOptions().setWaitUntil(WaitUntilState.DOMCONTENTLOADED));
                assertThat(p.getByTestId("movie-card").first()).isVisible(new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
                p.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName("Tìm kiếm").setExact(true)).click();
                p.getByTestId("movie-search").fill("Dune");assertThat(p.getByTestId("movie-card")).hasCount(1);
                p.getByTestId("movie-card").first().hover();p.getByTestId("book-movie").first().click();
                assertThat(p).hasURL(Pattern.compile(".*/booking/dune-part-two"));
                assertThat(p.locator("button[aria-label^='Ghế ']")).hasCount(64);
                BookingPage booking=new BookingPage(p);booking.selectShowtime("18:30");booking.selectFreeSeats(1);booking.expectTotal("95.000đ");
            }
        }
    }
    @Test @ExcelCase(value="NFR-03",scope="Chromium smoke: catalog, search, booking and seat total; not the entire functional suite") public void NFR_03_chromiumSmoke(){browserSmoke("chromium");}
    @Test @ExcelCase(value="NFR-04",scope="Firefox smoke: catalog, search, booking and seat total; not the entire functional suite") public void NFR_04_firefoxSmoke(){browserSmoke("firefox");}
    @Test @ExcelCase(value="NFR-05",scope="WebKit smoke: catalog, search, booking and seat total; not the entire functional suite") public void NFR_05_webkitSmoke(){browserSmoke("webkit");}
    @Test @ExcelCase("NFR-06") public void NFR_06_tabletLayout() {
        page.setViewportSize(768,1024);home();noHorizontalOverflow();booking();noHorizontalOverflow();
        BoundingBox last=page.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName("Ghế H8").setExact(true)).boundingBox();
        assertTrue("Seat grid must fit tablet width",last.x>=0&&last.x+last.width<=769);
    }
    @Test @ExcelCase("NFR-07") public void NFR_07_mobileBookingAndQrFit() {
        page.setViewportSize(375,812);BookingPage b=new BookingPage(page);b.gotoMovie("dune-part-two");
        Locator date=page.locator("input[type='date']");assertThat(date).isVisible(new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
        String tomorrow=LocalDate.now().plusDays(1).toString();
        Response response=page.waitForResponse(r->r.url().contains("/api/showtimes")&&r.url().contains("date="+tomorrow),new Page.WaitForResponseOptions().setTimeout(30000),()->date.fill(tomorrow));
        assertEquals(200,response.status());button("18:30").click();b.selectFreeSeats(1);noHorizontalOverflow();b.continueButton().click();
        page.getByLabel("Họ và tên").fill("Automation Read Only");page.getByLabel("Email nhận vé").fill("observer@example.invalid");page.getByTestId("login-continue").click();
        assertThat(page.getByAltText("Mã QR thanh toán NAPAS")).isVisible();noHorizontalOverflow();
        BoundingBox modal=page.locator("div.fixed.inset-0 > div").last().boundingBox();
        assertTrue("QR dialog must fit 375x812 viewport",modal.x>=0&&modal.y>=0&&modal.x+modal.width<=376&&modal.y+modal.height<=813);
    }
}
