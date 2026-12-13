package tests;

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
}
