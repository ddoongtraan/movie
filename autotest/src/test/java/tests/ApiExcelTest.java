package tests;

import java.util.*;
import java.time.LocalDate;
import java.util.regex.Pattern;
import pages.BookingPage;
import base.AdminSession;
import com.microsoft.playwright.options.AriaRole;
import com.microsoft.playwright.options.RequestOptions;

import base.*;
import org.junit.Test;
import static org.junit.Assert.*;
import com.microsoft.playwright.*;
import com.google.gson.*;

public class ApiExcelTest extends ExcelReadOnlySupport {
    @Test @ExcelCase("API-04") public void API_04_featuredMovie() {
        JsonObject movie=featured();org.junit.Assume.assumeTrue("Needs a featured movie",movie!=null);
        assertTrue("Returned movie must be marked featured",movie.get("featured").getAsBoolean());
        assertFalse(movie.get("title").getAsString().isBlank());
    }
    @Test @ExcelCase("API-09") public void API_09_quotePercentVoucher() {
        String code=offer("PERCENT",1,20).get("sampleCode").getAsString();APIResponse r=quote(code,2);assertEquals(200,r.status());
        JsonObject data=JsonParser.parseString(r.text()).getAsJsonObject().getAsJsonObject("data");assertEquals(38000,data.get("discount").getAsLong());assertEquals(152000,data.get("total").getAsLong());
    }
    @Test @ExcelCase("API-10") public void API_10_tooFewSeatsForVoucher() {
        String code=offer("AMOUNT",2,30000).get("sampleCode").getAsString();APIResponse r=quote(code,1);assertEquals(400,r.status());
        assertTrue(JsonParser.parseString(r.text()).getAsJsonObject().get("error").getAsString().contains("2 ghế"));
    }
    @Test @ExcelCase(value="API-11",scope="Invalid voucher-preview payload; no persistent writes") public void API_11_invalidPayloadTypes() {
        APIResponse r=quote("INVALID-PAYLOAD-TEST","not-a-number");assertEquals(400,r.status());
        assertTrue(JsonParser.parseString(r.text()).getAsJsonObject().has("error"));
    }


    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("API-01")
    public void api01_ping() {
        APIResponse res = page.request().get(API_URL + "/api/ping");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("message"));
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("API-02")
    public void api02_health() {
        APIResponse res = page.request().get(API_URL + "/api/health");
        assertEquals(200, res.status());
        assertTrue(res.text().replace(" ", "").contains("\"ok\":true"));
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("API-03")
    public void api03_listMovies() {
        APIResponse res = page.request().get(API_URL + "/api/movies");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("Dune: Part Two"));
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("API-05")
    public void api05_unknownMovieReturns404() {
        APIResponse res = page.request().get(API_URL + "/api/movies/invalid-id");
        assertEquals(404, res.status());
    }

    @org.junit.experimental.categories.Category(base.CoreCase.class)
    @Test
    @base.ExcelCase("API-14")
    public void api14_dashboardStats() {
        APIResponse res = page.request().get(API_URL + "/api/stats");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("revenueByDay"));
    }
}
