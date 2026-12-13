package base;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.junit.After;
import org.junit.AfterClass;
import org.junit.Before;
import org.junit.BeforeClass;

import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;

public class BaseTest {

    @org.junit.Rule
    public final ExcelResultWatcher excelResults = new ExcelResultWatcher();

    public static final String BASE_URL = System.getProperty("base.url", "https://movie.pfxsoft.com.vn");
    public static final boolean HEADLESS = Boolean.parseBoolean(System.getProperty("headless", "false"));
    public static final Path AUTH_FILE = Paths.get("auth.json");

    protected static Playwright playwright;
    protected static Browser browser;
    protected BrowserContext context;
    protected Page page;

    @BeforeClass
    public static void launchBrowser() {
        playwright = Playwright.create();
        browser = playwright.chromium().launch(
            new BrowserType.LaunchOptions().setHeadless(HEADLESS)
                .setSlowMo(Double.parseDouble(System.getProperty("slow.mo", "200"))));
    }

    @Before
    public void createContext() {
        context = browser.newContext();
        context.setDefaultTimeout(10000);
        context.setDefaultNavigationTimeout(30000);
        page = context.newPage();
    }

    @After
    public void closeContext() {
        if (context != null) context.close();
    }

    @AfterClass
    public static void closeBrowser() {
        if (browser != null) browser.close();
        if (playwright != null) playwright.close();
    }
}
