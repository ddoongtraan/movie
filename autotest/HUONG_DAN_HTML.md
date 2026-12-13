# Bao cao HTML bang Maven Surefire Report

Chay test va tu dong tao HTML (ke ca khi test Fail):

```powershell
cd D:\vnua-automation
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\run-tests.ps1
Start-Process .\target\site\surefire-report.html
```

Chi tao lai HTML tu XML Maven da co, khong chay lai test:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\generate-report.ps1
```

Trong Eclipse: chuot phai project > Run As > Maven build... > Goals:
`surefire-report:report-only`. Bao cao o `target/site/surefire-report.html`.
Goal nay doc XML Maven, khong doc truc tiep ket qua trong tab JUnit Eclipse.
Neu chi chay JUnit trong Eclipse thi can export/chuyen ket qua truoc;
khong nen doc XML Maven cu va coi la ket qua Eclipse moi.

`run-tests.ps1` luu XML luot truoc trong `target/surefire-archive`, giu rieng
XML luot moi trong `target/surefire-reports` de tranh dem trung ca.
Ma thoat van bao loi neu test that bai, du HTML da tao thanh cong.

Bao cao Eclipse ngay 13/12/2026 trong `outputs/surefire-eclipse-20261213`
nhap tu watcher cua run `20261213-200345-581` va doi chieu anh JUnit:
102 ca = 51 Pass + 12 Fail + 1 Error + 38 Skipped. Khong phai luot Maven moi.
Khong co thoi gian tung ca hay full stack trace trong CSV, nen cac o thoi gian
0 trong bao cao nay khong la so do. Tong thoi gian tren anh: 454.747 giay.

Tai lieu: https://maven.apache.org/surefire-archives/surefire-3.5.5/maven-surefire-report-plugin/report-only-mojo.html
