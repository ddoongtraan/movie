package base;


import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.TimeoutError;
import com.microsoft.playwright.options.AriaRole;

public class AdminSession {

    public static final String ADMIN_EMAIL = System.getProperty("admin.email", System.getenv().getOrDefault("ADMIN_EMAIL", "admin@vnuacinema.vn"));
    public static final String ADMIN_PASSWORD = System.getProperty("admin.password", System.getenv().getOrDefault("ADMIN_PASSWORD", "admin123"));
    public static final String ADMIN_URL = BaseTest.BASE_URL + "/admin";

    public static BrowserContext newContext(Browser browser) {
        Browser.NewContextOptions options = new Browser.NewContextOptions();
        BrowserContext ctx = browser.newContext(options);
        ctx.setDefaultTimeout(10000);
        ctx.setDefaultNavigationTimeout(30000);
        return ctx;
    }

    public static void ensureLoggedIn(Page page, BrowserContext ctx) {
        page.navigate(ADMIN_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        Locator password = page.locator("input[type='password']").first();
        try {
            password.waitFor(new Locator.WaitForOptions().setTimeout(3000));
        } catch (TimeoutError e) {
            return;
        }
        page.getByLabel("Email", new Page.GetByLabelOptions().setExact(true)).fill(ADMIN_EMAIL);
        password.fill(ADMIN_PASSWORD);
        page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Đăng nhập").setExact(true)).click();
        com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat(page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Tổng quan").setExact(true))).isVisible();

    }
}