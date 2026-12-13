package tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

import org.junit.Test;

import com.microsoft.playwright.Page;
import com.microsoft.playwright.options.AriaRole;

import base.AdminSession;
import base.BaseTest;

public class AdminLoginTest extends BaseTest {

    @Test
    @base.ExcelCase("AUTHA-01")
    public void autha01_adminRequiresLogin() {
        page.navigate(AdminSession.ADMIN_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.locator("input[type='password']").first()).isVisible();
        assertThat(page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Đăng nhập").setExact(true))).isVisible();
    }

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