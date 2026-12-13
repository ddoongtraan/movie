package tests;

import base.*;
import org.junit.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;

public class CinemaExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();nav("Rạp chiếu");}
    @Test @ExcelCase("CIN-01") public void CIN_01_seedCinemas() {
        Assume.assumeTrue("Requires the three-cinema seed dataset",list("/api/cinemas").size()==3);
        assertThat(page.locator("tbody tr")).hasCount(3);
        for(String name:new String[]{"VNUA Cinema Landmark 81","VNUA Cinema Quận 1","VNUA Cinema Thảo Điền"})assertThat(row(name)).isVisible();
    }
    @Test @ExcelCase("CIN-02") public void CIN_02_addressesAndRooms() {
        String[] names={"Landmark 81","Quận 1","Thảo Điền"};int[] rooms={8,6,5};
        for(int i=0;i<names.length;i++){
            Locator r=row(names[i]);assertThat(r).isVisible();
            org.junit.Assert.assertFalse("Cinema address must not be blank",r.locator("td").nth(1).innerText().isBlank());
            assertThat(r.getByText(rooms[i]+" phòng",new Locator.GetByTextOptions().setExact(true))).isVisible();
        }
    }
    @Test @ExcelCase("CIN-03") public void CIN_03_cinemaStatuses() {
        assertThat(row("Landmark 81").getByText("Đang hoạt động")).isVisible();assertThat(row("Quận 1").getByText("Đang hoạt động")).isVisible();
        assertThat(row("Thảo Điền").getByText("Đang bảo trì")).isVisible();
    }
}
