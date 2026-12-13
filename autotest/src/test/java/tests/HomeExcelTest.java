package tests;

import base.*;
import org.junit.Test;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.*;
import java.util.regex.Pattern;

public class HomeExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("HOME-02") public void HOME_02_movieCardDetails() {
        home();
        for (Locator c:cards().all()) {
            assertThat(c.locator("img")).isVisible();
            assertFalse(c.locator("h3").innerText().isBlank());
            assertFalse(c.locator("p").first().innerText().isBlank());
            assertThat(c.getByText(Pattern.compile("Đang chiếu|Sắp chiếu"))).isVisible();
            assertTrue("Rating must be numeric",c.locator("span").nth(1).innerText().matches("\\d+(\\.\\d+)?"));
        }
    }
    @Test @ExcelCase("HOME-03") public void HOME_03_bookNowShowingMovie() {
        home(); button("Đang chiếu").click();
        cards().first().hover(); cards().first().getByTestId("book-movie").click();
        assertThat(page).hasURL(Pattern.compile(".*/booking/[^/]+$"));
    }
    @Test @ExcelCase("HOME-04") public void HOME_04_allSeedMovies() {
        home(); button("Sắp chiếu").click(); button("Tất cả").click();
        assertThat(cards()).hasCount(4);
    }
    @Test @ExcelCase("HOME-06") public void HOME_06_comingSoonFilter() {
        home(); button("Sắp chiếu").click(); assertThat(cards()).hasCount(1);
        assertThat(cards().first().getByText("Furiosa",new Locator.GetByTextOptions().setExact(true))).isVisible();
        assertThat(cards().first().getByText("Sắp chiếu",new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("HOME-07") public void HOME_07_sevenDayCinemaSchedule() {
        home(); Locator schedule=page.locator("#schedule");
        assertThat(schedule.getByRole(AriaRole.BUTTON,new Locator.GetByRoleOptions().setName(Pattern.compile("Hôm nay|Ngày mai|Thứ|thứ|Chủ|chủ")))).hasCount(7);
        assertThat(schedule.getByRole(AriaRole.COMBOBOX)).isVisible();
        assertThat(schedule.getByRole(AriaRole.BUTTON,new Locator.GetByRoleOptions().setName(Pattern.compile("^\\d{2}:\\d{2}$"))).first()).isVisible();
    }
    @Test @ExcelCase("HOME-08") public void HOME_08_changeCinemaInHomeSchedule() {
        home(); Locator schedule=page.locator("#schedule"), select=schedule.getByRole(AriaRole.COMBOBOX);
        assertThat(select).isVisible();
        String first=select.inputValue();
        select.selectOption(new SelectOption().setIndex(1));
        assertNotEquals("Selected cinema must change",first,select.inputValue());
        assertThat(schedule.getByRole(AriaRole.BUTTON,new Locator.GetByRoleOptions().setName(Pattern.compile("^\\d{2}:\\d{2}$"))).first()).isVisible();
    }
    @Test @ExcelCase("HOME-09") public void HOME_09_seedActivePromotions() {
        com.google.gson.JsonArray active=list("/api/promotions/active");
        org.junit.Assume.assumeTrue("Excel requires two active seeded promotion programs",active.size()==2);
        home(); Locator offers=page.locator("#offers");
        assertThat(offers.locator("article")).hasCount(2);
        assertThat(offers.getByText("Cuối tuần giảm 20%",new Locator.GetByTextOptions().setExact(true))).isVisible();
        assertThat(offers.getByText("Giảm 30.000đ",new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("HOME-10") public void HOME_10_customerLoginFromHeader() {
        home();page.locator("header").getByRole(AriaRole.LINK,new Locator.GetByRoleOptions().setName("Đăng nhập").setExact(true)).click();
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Đăng nhập để thanh toán"))).isVisible();
    }
    @Test @ExcelCase("HOME-12") public void HOME_12_mobileSingleColumn() {
        page.setViewportSize(375,812);home();noHorizontalOverflow();
        assertTrue(cards().count()>=2);
        BoundingBox a=cards().nth(0).boundingBox(),b=cards().nth(1).boundingBox();
        assertEquals("Cards must share the same column",a.x,b.x,1.0);
        assertTrue("Second card must be below first",b.y>a.y);
    }
}
