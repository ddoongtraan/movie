package base;

import org.junit.Assume;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

public abstract class ExcelAdminSupport extends ExcelReadOnlySupport {
    protected void loginAdmin() {
        String configured=System.getProperty("admin.password",System.getenv().getOrDefault("ADMIN_PASSWORD",""));
        Assume.assumeTrue("Set ADMIN_PASSWORD to a valid admin password before running management cases",!configured.isBlank());
        AdminSession.ensureLoggedIn(page,context);
    }
    protected void nav(String title) {
        page.getByTestId("admin-nav-"+title).click();
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName(title).setExact(true))).isVisible();
    }
    protected Locator row(String text) {return page.locator("tbody tr").filter(new Locator.FilterOptions().setHasText(text)).first();}
}
