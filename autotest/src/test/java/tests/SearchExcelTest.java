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
import com.microsoft.playwright.Locator;

public class SearchExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("SRCH-02") public void SRCH_02_caseInsensitive() {
        home();search().fill("wild robot");assertThat(cards()).hasCount(1);
        assertThat(cards().first().getByText("The Wild Robot")).isVisible();
    }
    @Test @ExcelCase("SRCH-03") public void SRCH_03_searchByGenre() {
        home();search().fill("Sci-Fi");
        assertThat(cards().filter(new Locator.FilterOptions().setHasText("Dune: Part Two"))).hasCount(1);
        assertThat(cards().filter(new Locator.FilterOptions().setHasText("The Wild Robot"))).hasCount(0);
    }
    @Test @ExcelCase("SRCH-04") public void SRCH_04_unmatchedKeyword() {
        home();search().fill("PhimKhongTonTaiXYZ");assertThat(cards()).hasCount(0);
        assertThat(page.getByText("Không tìm thấy phim phù hợp.")).isVisible();
    }
    @Test @ExcelCase("SRCH-05") public void SRCH_05_clearRestoresMovies() {
        home();Locator input=search();input.fill("Dune");assertThat(cards()).hasCount(1);
        input.fill("");assertThat(cards()).hasCount(4);
    }
    @Test @ExcelCase("SRCH-06") public void SRCH_06_combineSearchAndStatus() {
        home();search().fill("Dune");button("Sắp chiếu").click();
        assertThat(cards()).hasCount(0);assertThat(page.getByText("Không tìm thấy phim phù hợp.")).isVisible();
    }


    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("SRCH-01")
    public void srch01_searchByExactName() {
        home();
        search().fill("Dune");
        assertThat(page.getByText("Dune: Part Two").first()).isVisible();
        assertThat(page.getByText("The Wild Robot")).hasCount(0);
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("SRCH-07")
    public void srch07_scriptInputIsNotExecuted() {
        boolean[] dialogShown = {false};
        page.onDialog(d -> { dialogShown[0] = true; d.dismiss(); });
        home();
        search().fill("<script>alert(1)</script>");
        page.waitForTimeout(800);
        assertFalse("Mã script không được thực thi", dialogShown[0]);
    }
}
