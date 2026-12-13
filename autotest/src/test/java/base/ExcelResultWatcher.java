package base;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.ZonedDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import org.junit.AssumptionViolatedException;
import org.junit.rules.TestWatcher;
import org.junit.runner.Description;

/** Appends evidence from actual JUnit runs; it never marks an unexecuted case Pass. */
public final class ExcelResultWatcher extends TestWatcher {
    private static final String RUN = ZonedDateTime.now(ZoneId.of("Asia/Bangkok"))
        .format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS"));
    @Override protected void starting(Description d) {
        ExcelCase c = d.getAnnotation(ExcelCase.class);
        if (c != null) System.out.println("[EXCEL " + c.value() + "] " + d.getMethodName());
    }
    @Override protected void succeeded(Description d) { save(d, "Pass", ""); }
    @Override protected void failed(Throwable e, Description d) {
        boolean loginBlocked = Arrays.stream(e.getStackTrace())
            .anyMatch(s -> s.getClassName().equals("base.AdminSession"));
        save(d, loginBlocked ? "Blocked" : "Fail", firstLine(e));
    }
    @Override protected void skipped(AssumptionViolatedException e, Description d) {
        save(d, "Blocked", firstLine(e));
    }
    private static String firstLine(Throwable e) {
        String message = e.getMessage();
        return e.getClass().getSimpleName() + ": " + (message == null ? "" : message.strip().split("\\R", 2)[0]);
    }
    private static String quote(String s) { return "\"" + s.replace("\"", "\"\"") + "\""; }
    private static synchronized void save(Description d, String result, String detail) {
        ExcelCase c = d.getAnnotation(ExcelCase.class);
        if (c == null) return;
        try {
            Path path = Path.of("target", "excel-run-results.csv");
            Files.createDirectories(path.getParent());
            if (!Files.exists(path)) Files.writeString(path,
                "Run ID,Case ID,Class,Method,Result,Coverage,Detail\n", StandardCharsets.UTF_8);
            String[] cells = {RUN, c.value(), d.getClassName(), d.getMethodName(), result, c.scope(), detail};
            Files.writeString(path, String.join(",", Arrays.stream(cells).map(ExcelResultWatcher::quote).toList()) + "\n",
                StandardCharsets.UTF_8, StandardOpenOption.APPEND);
            System.out.println("[EXCEL " + c.value() + "] " + result);
        } catch (Exception e) {
            throw new IllegalStateException("Cannot save Excel test results", e);
        }
    }
}
