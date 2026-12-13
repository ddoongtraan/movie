package tests;

import base.*;
import org.junit.Test;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;

public class AdminAuthExcelTest extends ExcelAdminSupport {
    @Test @ExcelCase("AUTHA-06") public void AUTHA_06_logout() {
        loginAdmin();button("Đăng xuất").click();assertThat(page.getByLabel("Email",new Page.GetByLabelOptions().setExact(true))).isVisible();
        assertThat(page.getByLabel("Mật khẩu")).isVisible();assertThat(page.getByTestId("admin-nav-Phim")).hasCount(0);
    }
    @Test @ExcelCase("AUTHA-07") public void AUTHA_07_loginScreenElements() {
        navigate("/admin");assertThat(page.getByAltText("Học viện Nông nghiệp Việt Nam")).isVisible();
        assertThat(page.getByLabel("Email",new Page.GetByLabelOptions().setExact(true))).isVisible();assertThat(page.getByLabel("Mật khẩu")).isVisible();
        assertThat(page.getByTestId("admin-login")).isVisible();
        assertThat(button("Đăng nhập bằng Google").or(page.locator("iframe[src*='accounts.google.com']")).first()).isVisible();
    }
}
