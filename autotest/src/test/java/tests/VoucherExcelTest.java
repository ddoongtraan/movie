package tests;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.google.gson.*;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import java.util.regex.Pattern;
import pages.BookingPage;

/** Quotes existing unused vouchers. No promotions are created and no voucher is consumed. */
public class VoucherExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("VCH-02") public void VCH_02_amountDiscountWithTwoSeats() {
        String code=offer("AMOUNT",2,30000).get("sampleCode").getAsString();
        BookingPage b=booking();b.selectFreeSeats(2);b.expectTotal("190.000đ");b.applyVoucher(code);b.expectTotal("160.000đ");
    }
    @Test @ExcelCase("VCH-03") public void VCH_03_quickSuggestionAppliesVoucher() {
        JsonObject o=offer("PERCENT",1,20);String code=o.get("sampleCode").getAsString();
        BookingPage b=booking();b.selectFreeSeats(1);
        page.getByRole(AriaRole.BUTTON,new Page.GetByRoleOptions().setName(Pattern.compile("^"+regexLiteral(code)+"\\s"))).click();
        assertThat(page.getByLabel("Mã voucher")).hasValue(code);b.expectTotal("76.000đ");
    }
    @Test @ExcelCase("VCH-05") public void VCH_05_unknownVoucherReturns404() {
        BookingPage b=booking();b.selectFreeSeats(1);
        Response response=page.waitForResponse(r->r.url().endsWith("/api/vouchers/preview"),()->b.applyVoucher("AUTOTEST-NOT-EXIST-"+java.util.UUID.randomUUID()));
        assertEquals("Excel VCH-05 requires HTTP 404 for unknown code",404,response.status());
        assertThat(page.getByText(Pattern.compile("Không tìm thấy.*voucher|không tồn tại",Pattern.CASE_INSENSITIVE))).isVisible();
        b.expectTotal("95.000đ");
    }
    @Test @ExcelCase("VCH-06") public void VCH_06_emptyVoucherRejected() {
        BookingPage b=booking();b.selectFreeSeats(1);page.getByLabel("Mã voucher").fill("");
        if(button("Áp dụng").isEnabled()){
            button("Áp dụng").click();
            assertThat(page.getByText(Pattern.compile("Vui lòng nhập mã|Chưa nhập mã|Cần nhập mã",Pattern.CASE_INSENSITIVE))).isVisible();
        } else assertThat(button("Áp dụng")).isDisabled();
        b.expectTotal("95.000đ");
    }
    @Test @ExcelCase("VCH-10") public void VCH_10_lowercaseCode() {
        String code=offer("PERCENT",1,20).get("sampleCode").getAsString();
        BookingPage b=booking();b.selectFreeSeats(1);b.applyVoucher(code.toLowerCase(java.util.Locale.ROOT));b.expectTotal("76.000đ");
    }
    @Test @ExcelCase("VCH-11") public void VCH_11_removeVoucher() {
        String code=offer("PERCENT",1,20).get("sampleCode").getAsString();
        BookingPage b=booking();b.selectFreeSeats(1);b.applyVoucher(code);b.expectTotal("76.000đ");
        button("Bỏ mã").click();b.expectTotal("95.000đ");assertThat(page.getByLabel("Mã voucher")).hasValue("");
    }
    @Test @ExcelCase("VCH-12") public void VCH_12_discountCannotMakeTotalNegative() {
        JsonObject selected=null;
        for(JsonElement e:list("/api/promotions/active")){
            JsonObject o=e.getAsJsonObject();
            if(o.get("discountType").getAsString().equals("AMOUNT")&&o.get("discountValue").getAsInt()>=95000
                &&o.get("minSeats").getAsInt()==1&&!o.get("sampleCode").isJsonNull()&&o.get("remaining").getAsInt()>0){selected=o;break;}
        }
        Assume.assumeTrue("Needs an existing active one-seat discount >=95,000 VND",selected!=null);
        BookingPage b=booking();b.selectFreeSeats(1);b.applyVoucher(selected.get("sampleCode").getAsString());b.expectTotal("0đ");
    }
}
