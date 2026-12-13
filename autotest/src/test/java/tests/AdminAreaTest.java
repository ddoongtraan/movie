package tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;

import org.junit.Before;
import org.junit.Test;

import com.microsoft.playwright.Page;
import com.microsoft.playwright.options.AriaRole;

import base.AdminSession;
import base.BaseTest;

public class AdminAreaTest extends BaseTest {

    @Before
    public void loginWithSavedSession() {
        context.close();
        context = AdminSession.newContext(browser);
        page = context.newPage();
        AdminSession.ensureLoggedIn(page, context);
    }

    @Test
    @base.ExcelCase("DASH-01")
    public void dash01_fourSummaryCards() {
        for (String card : new String[] {"Vé hôm nay", "Doanh thu", "Phim đang chiếu", "Người dùng"}) {
            assertThat(page.getByText(card).first()).isVisible();
        }
    }

    @Test
    @base.ExcelCase("MOV-01")
    public void mov01_movieListShowsSeedMovies() {
        page.getByRole(AriaRole.BUTTON,
            new Page.GetByRoleOptions().setName("Phim").setExact(true)).first().click();
        assertThat(page.getByText("Dune: Part Two").first()).isVisible();
        assertThat(page.getByText("Furiosa").first()).isVisible();
    }
}