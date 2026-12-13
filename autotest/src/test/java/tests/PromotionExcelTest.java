package tests;

import base.*;
import org.junit.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.google.gson.*;

public class PromotionExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();nav("Khuyến mại");}
    @Test @ExcelCase("PROMO-01") public void PROMO_01_seedProgramsAndSummary() {
        Assume.assumeTrue("Excel requires three seeded promotion programs",list("/api/promotions").size()==3);
        assertThat(page.locator("tbody tr")).hasCount(3);
        for(String title:new String[]{"Đang chạy","Voucher còn lại","Đã giữ hoặc dùng"})assertThat(page.getByText(title,new Page.GetByTextOptions().setExact(true)).first()).isVisible();
    }
    @Test @ExcelCase("PROMO-02") public void PROMO_02_discountQuantityDatesAndStatus() {
        JsonArray programs=list("/api/promotions");Assume.assumeTrue("Needs a promotion",programs.size()>0);
        JsonObject p=programs.get(0).getAsJsonObject();Locator r=row(p.get("name").getAsString());assertThat(r).isVisible();
        assertThat(r.getByText("Từ "+p.get("minSeats").getAsInt()+" ghế",new Locator.GetByTextOptions().setExact(true))).isVisible();
        assertThat(r.getByText(p.get("startDate").getAsString(),new Locator.GetByTextOptions().setExact(false))).isVisible();
        assertThat(r.getByText(p.get("endDate").getAsString(),new Locator.GetByTextOptions().setExact(false))).isVisible();
        String label=p.get("discountType").getAsString().equals("PERCENT")?"Giảm "+p.get("discountValue").getAsInt()+"%":"Giảm "+money(p.get("discountValue").getAsLong());
        assertThat(r.getByText(label,new Locator.GetByTextOptions().setExact(false))).isVisible();
    }
    @Test @ExcelCase("PROMO-07") public void PROMO_07_viewVoucherListWithoutEditing() {
        JsonArray programs=list("/api/promotions");Assume.assumeTrue("Needs issued vouchers",programs.size()>0);
        JsonObject p=programs.get(0).getAsJsonObject();row(p.get("name").getAsString()).getByRole(com.microsoft.playwright.options.AriaRole.BUTTON,new Locator.GetByRoleOptions().setName("Voucher").setExact(true)).click();
        assertThat(page.getByRole(com.microsoft.playwright.options.AriaRole.HEADING,new Page.GetByRoleOptions().setName(p.get("name").getAsString()).setExact(true))).isVisible();
        for(JsonElement e:p.getAsJsonArray("vouchers"))assertThat(page.getByText(e.getAsJsonObject().get("code").getAsString(),new Page.GetByTextOptions().setExact(true))).isVisible();
    }
}
