package tests;

import base.*;
import org.junit.*;
import static com.microsoft.playwright.assertions.PlaywrightAssertions.assertThat;
import com.microsoft.playwright.*;
import com.microsoft.playwright.options.AriaRole;

public class MovieExcelTest extends ExcelAdminSupport {
    @Test @ExcelCase("MOV-02") public void MOV_02_openNewMovieFormWithoutSaving() {
        loginAdmin();nav("Phim");button("Thêm phim mới").click();
        for(String label:new String[]{"Tên phim","Thể loại","Thời lượng","Rating","Ảnh poster (URL)"})assertThat(page.getByLabel(label,new Page.GetByLabelOptions().setExact(true))).isVisible();
        assertThat(button("Hủy")).isVisible();button("Hủy").click();
        assertThat(page.getByRole(AriaRole.HEADING,new Page.GetByRoleOptions().setName("Phim").setExact(true))).isVisible();
    }
}
