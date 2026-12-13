package tests;

import java.util.*;
import java.time.LocalDate;
import java.util.regex.Pattern;
import pages.BookingPage;
import base.AdminSession;
import com.microsoft.playwright.options.AriaRole;
import com.microsoft.playwright.options.RequestOptions;
import static org.junit.Assert.*;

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


    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("AUTHA-01")
    public void autha01_adminRequiresLogin() {
        page.navigate(AdminSession.ADMIN_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.locator("input[type='password']").first()).isVisible();
        assertThat(page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Đăng nhập").setExact(true))).isVisible();
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("AUTHA-08")
    public void autha08_fakeCredentialsMustBeRejected() {
        page.navigate(AdminSession.ADMIN_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        page.getByLabel("Email", new Page.GetByLabelOptions().setExact(true)).fill("khongtontai@example.com");
        page.locator("input[type='password']").first().fill("mat_khau_sai_123");
        page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Đăng nhập").setExact(true)).click();
        try {
            assertThat(page.getByText(java.util.regex.Pattern.compile("Email hoặc mật khẩu|Chưa cấu hình đăng nhập"))).isVisible();
            assertThat(page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Tổng quan").setExact(true))).hasCount(0);
            assertThat(page.locator("input[type='password']").first()).isVisible();
        } catch (RuntimeException | AssertionError failure) {
            try {
                java.nio.file.Path evidence = java.nio.file.Paths.get("target", "test-artifacts", "admin-invalid-credentials.png");
                java.nio.file.Files.createDirectories(evidence.getParent());
                page.screenshot(new Page.ScreenshotOptions().setPath(evidence).setFullPage(true));
                System.err.println("Failure screenshot: " + evidence.toAbsolutePath());
                System.err.println("Actual URL: " + page.url());
                System.err.println("Actual visible text: " + page.locator("body").innerText());
            } catch (Exception captureError) {
                failure.addSuppressed(captureError);
            }
            throw failure;
        }
    }
}
