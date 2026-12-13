# Java automation for VNUA Cinema

Java 21, Maven, Playwright 1.49 and JUnit 4. Contains 20 core tests and 82 additional Excel-mapped tests (102 coded cases across 17 group classes). See HUONG_DAN_ECLIPSE.md and TESTCASE_MAPPING.csv for prerequisites and cases not yet automated. Import this folder as an Existing Maven Project in Eclipse.

## Run on Windows

Set `ADMIN_PASSWORD` in your terminal to the same secret configured on the backend, then run:

```powershell
.\run-tests.ps1
# Optional local/staging URLs:
.\run-tests.ps1 -BaseUrl http://localhost:4173 -ApiUrl http://localhost:8080
```

The runner uses trusted Windows root certificates for Maven and the Playwright Node driver. TLS verification stays enabled. CA exports and reports stay in ignored `target/`.

On other platforms use `mvn test -Dheadless=true -Dbase.url=... -Dapi.url=...` with your platform's trusted CA configured as needed.

Install Chromium once if missing: `mvn exec:java -Dexec.mainClass=com.microsoft.playwright.CLI -Dexec.args="install chromium"`.

For Eclipse, use Java 21, Maven > Update Project, then Run As > JUnit Test on `suites/ExcelTestSuite.java`. Configure `ADMIN_PASSWORD` in the run configuration environment. If a corporate antivirus/proxy inserts certificates, provide `NODE_EXTRA_CA_CERTS` pointing to a trusted CA PEM exported by the runner.

## Coverage and test data

Home/search/filter/404, booking navigation, tomorrow showtimes, seat totals, disabled payment with no seats, invalid movie, admin gate/dashboard/movie list, API ping/health/movies/stats, percent voucher and minimum-seat validation.

Tomorrow avoids time-of-day failures. Seat selection uses accessible labels and clears the default E7 selection. Voucher tests create uniquely named temporary promotions and delete only those promotions in `finally`; they do not complete payment or consume vouchers. These tests write temporary promotion data on the configured API. Film cases currently expect the seeded Dune/The Wild Robot/Furiosa data and 95,000 VND per seat.

The invalid-password test must fail on an old deployment that still opens admin without checking credentials. Deploy both frontend and backend fixes before expecting it to pass. Backend `ADMIN_EMAIL` and `ADMIN_PASSWORD` must be configured; there is no default server password. Google sign-in remains separate.

This change fixes the password login bypass. It does not introduce a general authorization/session layer for existing management API endpoints; the repository's separate security tests cover those additional requirements.
