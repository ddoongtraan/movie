package tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import static org.junit.Assert.assertEquals;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.Test;
import base.BaseTest;
import pages.BookingPage;
import com.microsoft.playwright.APIResponse;
import com.microsoft.playwright.options.RequestOptions;

public class VoucherTest extends BaseTest {
    private static final String API_URL = System.getProperty("api.url", "https://movie-api.pfxsoft.com.vn");

    @SuppressWarnings("unchecked")
    private Map<String, Object> createPromotion(String type, int value, int minSeats) {
        Map<String, Object> data = Map.of(
            "name", "AUTOTEST-" + UUID.randomUUID(), "description", "Temporary automation fixture",
            "discountType", type, "discountValue", value, "quantity", 1,
            "startDate", LocalDate.now().minusDays(1).toString(),
            "endDate", LocalDate.now().plusDays(7).toString(), "status", "ACTIVE", "minSeats", minSeats);
        APIResponse response = page.request().post(API_URL + "/api/promotions", RequestOptions.create().setData(data));
        assertEquals(response.text(), 201, response.status());
        return (Map<String, Object>) page.evaluate("json => JSON.parse(json).data", response.text());
    }

    @SuppressWarnings("unchecked")
    private String code(Map<String, Object> promotion) {
        return (String) ((List<Map<String, Object>>) promotion.get("vouchers")).get(0).get("code");
    }

    private void remove(Map<String, Object> promotion) {
        APIResponse response = page.request().delete(API_URL + "/api/promotions/" + promotion.get("id"));
        org.junit.Assert.assertTrue("Fixture cleanup: " + response.status(), response.ok());
    }

    @Test
    @base.ExcelCase("VCH-01")
    public void vch01_percentVoucherOnOneSeat() {
        Map<String, Object> fixture = createPromotion("PERCENT", 20, 1);
        try {
            BookingPage booking = new BookingPage(page);
            booking.gotoMovie("dune-part-two");
            booking.selectShowtime("18:30");
            booking.selectFreeSeats(1);
            booking.expectTotal("95.000đ");
            booking.applyVoucher(code(fixture));
            booking.expectTotal("76.000đ");
        } finally { remove(fixture); }
    }

    @Test
    @base.ExcelCase("VCH-04")
    public void vch04_amountVoucherRejectedForOneSeat() {
        Map<String, Object> fixture = createPromotion("AMOUNT", 30000, 2);
        try {
            BookingPage booking = new BookingPage(page);
            booking.gotoMovie("dune-part-two");
            booking.selectShowtime("10:15");
            booking.selectFreeSeats(1);
            booking.applyVoucher(code(fixture));
            assertThat(page.getByText("Voucher này áp dụng khi đặt từ 2 ghế")).isVisible();
            booking.expectTotal("95.000đ");
        } finally { remove(fixture); }
    }
}
