package tests;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.google.gson.JsonObject;

public class TrailerExcelTest extends ExcelReadOnlySupport {
    private void openTrailer(){home();button("Trailer nổi bật").click();assertThat(button("Đóng trailer")).isVisible();}
    private boolean hasTrailer(){JsonObject movie=featured();return movie!=null&&!movie.get("trailerUrl").isJsonNull()&&!movie.get("trailerUrl").getAsString().isBlank();}
    @Test @ExcelCase("TRL-01") public void TRL_01_openFeaturedTrailer() {
        Assume.assumeTrue("Featured movie needs an uploaded trailer",hasTrailer());
        openTrailer();assertThat(page.locator("video")).isVisible();
    }
    @Test @ExcelCase(value="TRL-02",scope="Close button; Escape is not covered") public void TRL_02_closeByButton() {
        openTrailer();button("Đóng trailer").click();
        assertThat(button("Đóng trailer")).hasCount(0);assertThat(page.locator("video")).hasCount(0);
    }
    @Test @ExcelCase("TRL-03") public void TRL_03_closeByBackdrop() {
        openTrailer();page.locator("div.fixed.inset-0").last().click(new Locator.ClickOptions().setPosition(5,5));
        assertThat(button("Đóng trailer")).hasCount(0);
    }
    @Test @ExcelCase("TRL-04") public void TRL_04_missingTrailerMessage() {
        Assume.assumeTrue("Needs a featured movie without a trailer",featured()!=null);
        Assume.assumeFalse("Needs a featured movie without an uploaded trailer",hasTrailer());
        openTrailer();assertThat(page.getByText("Chưa có trailer MP4.",new Page.GetByTextOptions().setExact(false))).isVisible();
        assertThat(page.locator("video")).hasCount(0);
    }
    @Test @ExcelCase("TRL-05") public void TRL_05_uploadedMp4Loads() {
        Assume.assumeTrue("Featured movie needs an uploaded trailer",hasTrailer());openTrailer();
        String src=page.locator("video source").getAttribute("src");
        assertTrue("Expected /uploads/trailers/*.mp4",src.contains("/uploads/trailers/")&&src.toLowerCase().contains(".mp4"));
        page.waitForFunction("() => {const v=document.querySelector('video'); return v && v.readyState>=2 && !v.error;}",null,new Page.WaitForFunctionOptions().setTimeout(15000));
    }
}
