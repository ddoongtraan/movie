package tests;

import base.*;
import org.junit.Test;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import pages.BookingPage;

/** Opens information/QR dialogs only. Never clicks confirm-payment. */
public class PaymentExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("PAY-01") public void PAY_01_openInformationDialog() {
        informationModal();assertThat(page.getByLabel("Họ và tên")).isVisible();assertThat(page.getByLabel("Email nhận vé")).isVisible();
        assertThat(button("Đăng nhập bằng Google").or(page.locator("iframe[src*='accounts.google.com']")).first()).isVisible();
    }
    @Test @ExcelCase("PAY-02") public void PAY_02_invalidCustomerInformation() {
        informationModal();assertThat(page.getByTestId("login-continue")).isDisabled();
        page.getByLabel("Họ và tên").fill("Automation");page.getByLabel("Email nhận vé").fill("not-an-email");
        assertThat(page.getByTestId("login-continue")).isDisabled();
        page.getByLabel("Họ và tên").fill("");page.getByLabel("Email nhận vé").fill("observer@example.invalid");
        assertThat(page.getByTestId("login-continue")).isDisabled();
    }
    @Test @ExcelCase("PAY-03") public void PAY_03_openQrDialogWithoutPaying() {
        qrModal();assertThat(page.getByAltText("Mã QR thanh toán NAPAS")).isVisible();
        assertThat(page.getByText("95.000đ",new Page.GetByTextOptions().setExact(true)).last()).isVisible();
        assertThat(page.getByTestId("confirm-payment")).isVisible();
    }
    @Test @ExcelCase("PAY-04") public void PAY_04_qrAmountAfterDiscount() {
        String code=offer("PERCENT",1,20).get("sampleCode").getAsString();BookingPage b=booking();
        b.selectFreeSeats(4);b.applyVoucher(code);b.expectTotal("304.000đ");b.continueButton().click();
        page.getByLabel("Họ và tên").fill("Automation Read Only");page.getByLabel("Email nhận vé").fill("observer@example.invalid");
        page.getByTestId("login-continue").click();
        Locator modal=page.locator("div.fixed.inset-0").last();assertThat(modal.getByText("304.000đ",new Locator.GetByTextOptions().setExact(true))).isVisible();
    }
    @Test @ExcelCase("PAY-07") public void PAY_07_closeQrBeforePayment() {
        qrModal();page.locator("div.fixed.inset-0").last().locator("button").first().click();
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Quét mã để thanh toán"))).hasCount(0);
        assertThat(page.getByTestId("continue-payment")).isVisible();assertThat(selectedSeats()).hasCount(1);
    }
}
