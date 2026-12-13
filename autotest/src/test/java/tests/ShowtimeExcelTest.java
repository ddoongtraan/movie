package tests;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.google.gson.*;
import java.time.LocalDate;

public class ShowtimeExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();nav("Lịch chiếu");}
    @Test @ExcelCase("SHOW-01") public void SHOW_01_seedScheduleList() {
        JsonArray shows=list("/api/showtimes");Assume.assumeTrue("Excel requires the 481-showtime seed dataset",shows.size()==481);
        for(String column:new String[]{"Phim","Ngày · giờ","Rạp","Ghế","Thao tác"})assertThat(page.locator("thead").getByText(column,new Locator.GetByTextOptions().setExact(true))).isVisible();
        assertThat(page.getByText("481 suất",new Page.GetByTextOptions().setExact(true))).isVisible();assertThat(page.locator("tbody tr")).hasCount(40);
    }
    @Test @ExcelCase("SHOW-02") public void SHOW_02_soldAndTotalSeatCount() {
        JsonArray shows=list("/api/showtimes");Assume.assumeTrue("Needs a showtime",shows.size()>0);
        JsonObject first=shows.get(0).getAsJsonObject();String expected=first.getAsJsonArray("soldSeats").size()+" / "+first.get("totalSeats").getAsInt()+" ghế";
        assertThat(page.locator("tbody tr").first().getByText(expected,new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("SHOW-03") public void SHOW_03_filterByMovie() {
        Locator filter=page.getByLabel("Phim",new Page.GetByLabelOptions().setExact(true));assertThat(filter).isVisible();
        filter.selectOption(new com.microsoft.playwright.options.SelectOption().setLabel("Dune: Part Two"));
        assertThat(page.locator("tbody tr").first()).isVisible();
        for(Locator r:page.locator("tbody tr").all())assertEquals("Dune: Part Two",r.locator("td").first().innerText());
    }
    @Test @ExcelCase("SHOW-04") public void SHOW_04_filterByCinema() {
        Locator filter=page.getByLabel("Rạp",new Page.GetByLabelOptions().setExact(true));assertThat(filter).isVisible();
        filter.selectOption(new com.microsoft.playwright.options.SelectOption().setLabel("VNUA Cinema Landmark 81"));
        assertThat(page.locator("tbody tr").first()).isVisible();
        for(Locator r:page.locator("tbody tr").all())assertEquals("VNUA Cinema Landmark 81",r.locator("td").nth(2).innerText());
    }
    @Test @ExcelCase("SHOW-05") public void SHOW_05_filterByDate() {
        Locator filter=page.locator("input[type='date']");assertThat(filter).isVisible();filter.fill(LocalDate.now().toString());
        assertThat(page.locator("tbody tr").first()).isVisible();
        for(Locator r:page.locator("tbody tr").all())assertTrue(r.locator("td").nth(1).innerText().startsWith(LocalDate.now().toString()));
    }
}
