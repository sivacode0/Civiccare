# CivicCare Automated 1,200 Test Suite & Security/Load Testing System

This directory contains the automated testing infrastructure for the CivicCare application, covering **1,200 distinct test cases** across 4 testing categories with automated Excel report generation.

---

## 📁 Directory Structure

```
tests/
├── api/
│   └── test_api_suite.py           # 300 REST API Test Cases
├── selenium/
│   └── test_browser_suite.py       # 300 Browser / UI Test Cases
├── load/
│   └── test_load_suite.py          # 300 Performance & Load Scenarios
├── security/
│   └── test_security_suite.py      # 300 Security & Vulnerability Test Probes
└── run_all_tests.py                # Unified Master Test Harness

reports/
├── excel_formatter.py             # OpenPyXL Excel Styling Utility
├── api_test_report.xlsx           # Generated API Test Report (2 Sheets)
├── selenium_test_report.xlsx      # Generated Browser Test Report (2 Sheets)
├── load_test_report.xlsx          # Generated Load Test Report (2 Sheets)
└── vulnerability_test_report.xlsx # Generated Vulnerability Report (2 Sheets)
```

---

## 📊 Test Category Breakdowns (1,200 Total)

1. **API Testing (300 Cases)**: Covers Health, Registration, OTP, Login, Profile, Complaints CRUD, User Isolation, Admin RBAC, Notifications, and Chatbot endpoints.
2. **Browser Testing (300 Cases)**: Evaluates 10 primary user-facing screens and flows across 30 scenario variations each.
3. **Load Testing (300 Cases)**: Measures response times, throughput, P50/P95/P99 latency, and concurrency under 1 to 50 virtual users.
4. **Vulnerability Testing (300 Cases)**: Probes JWT security, Admin RBAC, IDOR/BOLA, SQLi, XSS, Path Traversal, File Upload Security, CORS, Error Leaks, and Prompt Injections safely against the isolated test environment.

---

## 💻 Local Execution Instructions

### Prerequisites
Ensure Python 3.10+ and required packages are installed:
```bash
pip install openpyxl requests uvicorn playwright
```

### Run All 1,200 Tests
To launch the backend server and execute all test suites sequentially:
```bash
python tests/run_all_tests.py
```

### Run Individual Test Categories
Ensure the test server is running on `http://127.0.0.1:3001` (or set `CIVICCARE_TEST_API_URL`):
```bash
python tests/api/test_api_suite.py
python tests/selenium/test_browser_suite.py
python tests/load/test_load_suite.py
python tests/security/test_security_suite.py
```

---

## ⚙️ GitHub Actions CI/CD Integration

The workflow defined in `.github/workflows/automated_tests.yml` automatically triggers on `push` or `pull_request` to `main`/`master` as well as via manual `workflow_dispatch`.

All 4 Excel reports are generated during CI execution and uploaded as workflow artifacts retention for 30 days.
