package tests;

import java.util.*;
import java.time.LocalDate;
import java.util.regex.Pattern;
import pages.BookingPage;
import base.AdminSession;
import com.microsoft.playwright.options.RequestOptions;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import com.google.gson.*;

public class DashboardExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();}
    @Test @ExcelCase("DASH-02") public void DASH_02_revenueCountsOnlyPaidBookings() {
        long sum=0;for(JsonElement e:list("/api/bookings")){JsonObject b=e.getAsJsonObject();if(b.get("status").getAsString().equals("PAID"))sum+=b.get("total").getAsLong();}
        assertEquals("Stats revenue must equal PAID booking totals",sum,getJson("/api/stats").getAsJsonObject("data").get("revenue").getAsLong());
        assertThat(page.getByText(money(sum),new Page.GetByTextOptions().setExact(true)).first()).isVisible();
    }
    @Test @ExcelCase("DASH-04") public void DASH_04_sevenDayRevenueChart() {
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Doanh thu 7 ngày"))).isVisible();
        for(int i=1;i<=7;i++)assertThat(page.getByText("N"+i,new Page.GetByTextOptions().setExact(true))).isVisible();
        assertEquals(7,getJson("/api/stats").getAsJsonObject("data").getAsJsonArray("revenueByDay").size());
    }
    @Test @ExcelCase("DASH-05") public void DASH_05_quickNavigation() {
        Locator quick=page.locator("div.rounded-2xl").filter(new Locator.FilterOptions().setHas(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Truy cập nhanh")))).last();
        for(String title:new String[]{"Phim","Lịch chiếu","Khuyến mại"}){
            quick.getByRole(AriaRole.BUTTON,new Locator.GetByRoleOptions().setName(title).setExact(true)).click();
            assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName(title).setExact(true))).isVisible();nav("Tổng quan");
        }
    }
    @Test @ExcelCase("DASH-06") public void DASH_06_seedShowingMovieCount() {
        long showing=0;for(JsonElement e:list("/api/movies"))if(e.getAsJsonObject().get("status").getAsString().equals("NOW_SHOWING"))showing++;
        assertEquals("Excel seed requires 3 NOW_SHOWING movies",3,showing);
        assertEquals(showing,getJson("/api/stats").getAsJsonObject("data").get("showingMovies").getAsLong());
        Locator card=page.locator("div.rounded-2xl").filter(new Locator.FilterOptions().setHas(page.getByText("Phim đang chiếu",new Page.GetByTextOptions().setExact(true)))).last();
        assertThat(card.getByText("3",new Locator.GetByTextOptions().setExact(true))).isVisible();
    }


    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("DASH-01")
    public void dash01_fourSummaryCards() {
        for (String card : new String[] {"Vé hôm nay", "Doanh thu", "Phim đang chiếu", "Người dùng"}) {
            assertThat(page.getByText(card).first()).isVisible();
        }
    }
}
