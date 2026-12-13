package tests;

import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import static org.junit.Assert.assertFalse;

import java.util.regex.Pattern;

import org.junit.Test;

import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.options.AriaRole;

import base.BaseTest;

public class HomeTest extends BaseTest {

    private void openHome() {
        page.navigate(BASE_URL, new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.getByTestId("movie-card").first()).isVisible(
            new com.microsoft.playwright.assertions.LocatorAssertions.IsVisibleOptions().setTimeout(15000));
    }

    private Locator searchBox() {
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Tìm kiếm").setExact(true)).click();
        return page.getByPlaceholder(Pattern.compile("Tìm", Pattern.CASE_INSENSITIVE)).first();
    }

    @Test
    @base.ExcelCase("HOME-01")
    public void home01_pageLoads() {
        openHome();
        assertThat(page).hasTitle(Pattern.compile("VNUA Cinema"));
        assertThat(page.getByText("Dune: Part Two").first()).isVisible();
    }

    @Test
    @base.ExcelCase("HOME-05")
    public void home05_filterNowShowing() {
        openHome();
        page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Đang chiếu")).first().click();
        assertThat(page.getByText("The Wild Robot").first()).isVisible();
        assertThat(page.getByText("Furiosa")).hasCount(0);
    }

    @Test
    @base.ExcelCase("HOME-11")
    public void home11_unknownRouteShows404() {
        page.navigate(BASE_URL + "/duong-dan-khong-ton-tai", new com.microsoft.playwright.Page.NavigateOptions().setWaitUntil(com.microsoft.playwright.options.WaitUntilState.DOMCONTENTLOADED));
        assertThat(page.getByText("404").first()).isVisible();
    }

    @Test
    @base.ExcelCase("SRCH-01")
    public void srch01_searchByExactName() {
        openHome();
        searchBox().fill("Dune");
        assertThat(page.getByText("Dune: Part Two").first()).isVisible();
        assertThat(page.getByText("The Wild Robot")).hasCount(0);
    }

    @Test
    @base.ExcelCase("SRCH-07")
    public void srch07_scriptInputIsNotExecuted() {
        boolean[] dialogShown = {false};
        page.onDialog(d -> { dialogShown[0] = true; d.dismiss(); });
        openHome();
        searchBox().fill("<script>alert(1)</script>");
        page.waitForTimeout(800);
        assertFalse("Mã script không được thực thi", dialogShown[0]);
    }
}