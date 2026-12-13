package tests;

import base.*;
import org.junit.*;
import static org.junit.Assert.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.RequestOptions;
import com.microsoft.playwright.options.AriaRole;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class SecurityExcelTest extends ExcelReadOnlySupport {
    @Test @org.junit.experimental.categories.Category(IsolatedData.class)
    @ExcelCase("SEC-01") public void SEC_01_anonymousManagementWritesRejected() {
        String host=URI.create(API_URL).getHost();
        Assume.assumeTrue("Writes require loopback API and AUTOTEST_DISPOSABLE=1",Set.of("localhost","127.0.0.1","::1").contains(host)&&"1".equals(System.getenv("AUTOTEST_DISPOSABLE")));
        String stamp=UUID.randomUUID().toString();
        Map<String,Map<String,Object>> payloads=new LinkedHashMap<>();
        payloads.put("movies",Map.of("title","AUTOTEST-SEC-"+stamp));
        payloads.put("users",Map.of("name","AUTOTEST-SEC-"+stamp,"email",stamp+"@example.invalid"));
        payloads.put("promotions",Map.of("name","AUTOTEST-SEC-"+stamp,"discountType","PERCENT","discountValue",10,
            "quantity",1,"minSeats",1,"status","ACTIVE","startDate",java.time.LocalDate.now().toString(),"endDate",java.time.LocalDate.now().plusDays(1).toString()));
        for(Map.Entry<String,Map<String,Object>> fixture:payloads.entrySet()){
            String endpoint=API_URL+"/api/"+fixture.getKey();
            APIResponse r=page.request().post(endpoint,RequestOptions.create().setData(fixture.getValue()));
            if(r.status()==201){String id=com.google.gson.JsonParser.parseString(r.text()).getAsJsonObject().getAsJsonObject("data").get("id").getAsString();page.request().delete(endpoint+"/"+id);}
            assertTrue("Anonymous POST "+endpoint+" must be 401/403, got "+r.status(),r.status()==401||r.status()==403);
            APIResponse deletion=page.request().delete(endpoint+"/nonexistent-"+stamp);
            assertTrue("Authorization must run before DELETE lookup",deletion.status()==401||deletion.status()==403);
        }
    }
    @Test @ExcelCase("SEC-02") public void SEC_02_serverValidatesAdminLogin() {
        navigate("/admin");page.getByLabel("Email",new Page.GetByLabelOptions().setExact(true)).fill("invalid-automation@example.invalid");page.getByLabel("Mật khẩu").fill("invalid-automation-password");
        Response r=page.waitForResponse(response->response.url().endsWith("/api/auth/admin/login"),()->button("Đăng nhập").click());
        assertTrue("Invalid login must be rejected by server with 401/403, got "+r.status(),r.status()==401||r.status()==403);
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Tổng quan").setExact(true))).hasCount(0);
    }
    @Test @ExcelCase(value="SEC-03",scope="Search and customer-name fields; bounded dialog observation") public void SEC_03_xssInputsDoNotExecute() {
        final boolean[] dialog={false};page.onDialog(d->{dialog[0]=true;d.dismiss();});
        home();search().fill("<img src=x onerror=alert(1)>");page.waitForTimeout(800);assertFalse("Search executed injected code",dialog[0]);
        informationModal();page.getByLabel("Họ và tên").fill("<script>alert(1)</script>");page.waitForTimeout(800);assertFalse("Name field executed injected code",dialog[0]);
    }
    @Test @ExcelCase(value="SEC-04",scope="Black-box malformed movie ID and query; database query implementation is not inspected") public void SEC_04_sqlInjectionDoesNotLeakDatabaseErrors() {
        String attack=URLEncoder.encode("' OR 1=1 --",StandardCharsets.UTF_8);
        APIResponse list=page.request().get(API_URL+"/api/movies?search="+attack);assertEquals(200,list.status());
        APIResponse item=page.request().get(API_URL+"/api/movies/"+attack);assertEquals(404,item.status());
        String text=(list.text()+item.text()).toLowerCase(Locale.ROOT);
        for(String secret:new String[]{"sqlstate","syntax error","postgresql://","pg_catalog"})assertFalse("Database detail leaked: "+secret,text.contains(secret));
    }
}
