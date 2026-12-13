package tests;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.AfterClass;
import org.junit.BeforeClass;
import org.junit.Test;

import com.microsoft.playwright.APIRequest;
import com.microsoft.playwright.APIRequestContext;
import com.microsoft.playwright.APIResponse;
import com.microsoft.playwright.Playwright;

public class ApiTest {

    @org.junit.Rule
    public final base.ExcelResultWatcher excelResults = new base.ExcelResultWatcher();

	private static final String API_URL = System.getProperty("api.url", "https://movie-api.pfxsoft.com.vn");

    private static Playwright playwright;
    private static APIRequestContext api;

    @BeforeClass
    public static void setUp() {
        playwright = Playwright.create();
        api = playwright.request().newContext(new APIRequest.NewContextOptions().setBaseURL(API_URL));
    }

    @AfterClass
    public static void tearDown() {
        api.dispose();
        playwright.close();
    }

    @Test
    @base.ExcelCase("API-01")
    public void api01_ping() {
        APIResponse res = api.get("/api/ping");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("message"));
    }

    @Test
    @base.ExcelCase("API-02")
    public void api02_health() {
        APIResponse res = api.get("/api/health");
        assertEquals(200, res.status());
        assertTrue(res.text().replace(" ", "").contains("\"ok\":true"));
    }

    @Test
    @base.ExcelCase("API-03")
    public void api03_listMovies() {
        APIResponse res = api.get("/api/movies");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("Dune: Part Two"));
    }

    @Test
    @base.ExcelCase("API-05")
    public void api05_unknownMovieReturns404() {
        APIResponse res = api.get("/api/movies/invalid-id");
        assertEquals(404, res.status());
    }

    @Test
    @base.ExcelCase("API-14")
    public void api14_dashboardStats() {
        APIResponse res = api.get("/api/stats");
        assertEquals(200, res.status());
        assertTrue(res.text().contains("revenueByDay"));
    }
}
