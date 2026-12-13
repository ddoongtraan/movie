package tests;

import base.*;
import org.junit.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.google.gson.*;

public class AdminBookingExcelTest extends ExcelAdminSupport {
    @Before public void authenticate(){loginAdmin();nav("Đơn vé");}
    @Test @ExcelCase("ADBK-01") public void ADBK_01_seedBookingsAndColumns() {
        Assume.assumeTrue("Excel requires eight seeded bookings",list("/api/bookings").size()==8);
        assertThat(page.locator("tbody tr")).hasCount(8);
        for(String column:new String[]{"Mã vé","Phim","Khách","Trạng thái","Thao tác"})assertThat(page.locator("thead").getByText(column,new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("ADBK-02") public void ADBK_02_bookingDetailsMatchApi() {
        JsonArray bookings=list("/api/bookings");Assume.assumeTrue("Needs a booking",bookings.size()>0);JsonObject b=bookings.get(0).getAsJsonObject();
        Locator r=row(b.get("ticketCode").getAsString());assertThat(r).isVisible();
        assertThat(r.getByText(b.get("customerName").getAsString(),new Locator.GetByTextOptions().setExact(true))).isVisible();
        assertThat(r.getByText(b.get("movieTitle").getAsString(),new Locator.GetByTextOptions().setExact(false))).isVisible();
        for(JsonElement seat:b.getAsJsonArray("seats"))assertThat(r.getByText(seat.getAsString(),new Locator.GetByTextOptions().setExact(false))).isVisible();
    }
    @Test @ExcelCase("ADBK-03") public void ADBK_03_paidDiscountedBooking() {
        JsonObject target=null;for(JsonElement e:list("/api/bookings")){JsonObject b=e.getAsJsonObject();if(b.get("status").getAsString().equals("PAID")&&b.get("total").getAsLong()==304000&&b.get("discount").getAsLong()==76000){target=b;break;}}
        Assume.assumeTrue("Needs PAID booking with total=304000 and discount=76000",target!=null);
        assertThat(row(target.get("ticketCode").getAsString()).getByText("Đã thanh toán · 304.000đ · giảm 76.000đ",new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("ADBK-04") public void ADBK_04_filterPaidBookings() {
        Locator filter=page.getByLabel("Trạng thái",new Page.GetByLabelOptions().setExact(true));assertThat(filter).isVisible();
        filter.selectOption(new com.microsoft.playwright.options.SelectOption().setLabel("Đã thanh toán"));
        assertThat(page.locator("tbody tr").first()).isVisible();
        for(Locator r:page.locator("tbody tr").all())assertThat(r.getByText("Đã thanh toán",new Locator.GetByTextOptions().setExact(false))).isVisible();
    }
}
