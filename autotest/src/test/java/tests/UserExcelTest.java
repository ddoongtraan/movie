package tests;

import base.*;
import org.junit.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.google.gson.*;

public class UserExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();nav("Người dùng");}
    @Test @ExcelCase("USR-01") public void USR_01_seedUsersAndColumns() {
        Assume.assumeTrue("Excel requires ten seeded users",list("/api/users").size()==10);
        assertThat(page.locator("tbody tr")).hasCount(10);
        for(String column:new String[]{"Tên","Email","Vai trò","Trạng thái","Thao tác"})assertThat(page.locator("thead").getByText(column,new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("USR-02") public void USR_02_rolesAndTicketCounts() {
        JsonArray users=list("/api/users");Assume.assumeTrue("Needs user records",users.size()>0);
        for(JsonElement e:users){JsonObject u=e.getAsJsonObject();String label=u.get("role").getAsString().equals("ADMIN")?"Quản trị":"Khách hàng";
            int tickets=u.has("tickets")&&!u.get("tickets").isJsonNull()?u.get("tickets").getAsInt():0;
            assertThat(row(u.get("email").getAsString()).getByText(label+" · "+tickets+" vé",new Locator.GetByTextOptions().setExact(true))).isVisible();}
    }
}
