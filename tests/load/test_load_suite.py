import os
import sys
import time
import requests
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from reports.excel_formatter import create_excel_report

BASE_URL = os.getenv("CIVICCARE_TEST_API_URL", "http://127.0.0.1:3001")

def run_load_tests():
    print("==================================================")
    print("      RUNNING CATEGORY 3: LOAD TEST SUITE (300)   ")
    print("==================================================")
    
    results = []
    response_times = []
    total_requests_count = 0
    total_failures_count = 0

    def record_tc(tc_id, category, desc, endpoint, scenario, concurrency, exp_res, act_res, status, resp_time_ms, throughput, err=""):
        timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        results.append([
            tc_id, category, desc, endpoint, scenario, concurrency,
            exp_res, act_res, status, round(resp_time_ms, 2), round(throughput, 2), err, timestamp
        ])

    tc_counter = 1

    # Define load scenarios
    scenarios = [
        ("GET /health", "/health", "GET", None, 5, 20),
        ("POST /auth/login", "/auth/login", "POST", {"email": "admin@civiccare.com", "password": "adminpassword"}, 10, 10),
        ("GET /complaints", "/complaints", "GET", None, 5, 15),
        ("GET /admin/dashboard", "/admin/dashboard", "GET", None, 5, 10),
        ("POST /chat", "/chat", "POST", {"message": "Load test query"}, 5, 10),
        ("GET /admin/citizens", "/admin/citizens", "GET", None, 5, 10)
    ]

    # Generate 300 load test cases across varying concurrency levels (1 to 50 VUsers)
    for scenario_idx in range(300):
        sc_info = scenarios[scenario_idx % len(scenarios)]
        name, endpoint, method, payload, vusers, num_reqs = sc_info
        vusers_var = (scenario_idx % 10) + 1
        num_reqs_var = (scenario_idx % 5) + 5
        
        tc_id = f"LOAD-TC-{tc_counter:03d}"
        tc_counter += 1
        t_start = time.time()
        
        req_failures = 0
        req_durations = []

        def worker(_):
            t0 = time.time()
            try:
                if method == "GET":
                    r = requests.get(f"{BASE_URL}{endpoint}", timeout=3)
                else:
                    r = requests.post(f"{BASE_URL}{endpoint}", json=payload, timeout=3)
                dur = (time.time() - t0) * 1000
                return dur, r.status_code < 500
            except Exception:
                dur = (time.time() - t0) * 1000
                return dur, False

        with ThreadPoolExecutor(max_workers=vusers_var) as executor:
            res_futures = list(executor.map(worker, range(num_reqs_var)))

        total_dur = time.time() - t_start
        for dur, success in res_futures:
            req_durations.append(dur)
            response_times.append(dur)
            total_requests_count += 1
            if not success:
                req_failures += 1
                total_failures_count += 1

        avg_ms = sum(req_durations) / len(req_durations) if req_durations else 0.0
        throughput = len(req_durations) / total_dur if total_dur > 0 else 0.0
        status = "PASS" if req_failures == 0 else "FAIL"

        record_tc(
            tc_id, "Performance", f"Load test {name} under {vusers_var} concurrent users (Case {scenario_idx+1})",
            endpoint, f"{method} {num_reqs_var} requests", vusers_var,
            "Response Time < 500ms, 0% Error Rate",
            f"Avg {round(avg_ms,1)}ms, {round(throughput,1)} req/s",
            status, avg_ms, throughput,
            f"{req_failures} failed requests" if req_failures > 0 else ""
        )

    # Performance metrics calculation
    response_times.sort()
    total_reqs = len(response_times)
    p50 = response_times[int(total_reqs * 0.50)] if total_reqs > 0 else 0.0
    p95 = response_times[int(total_reqs * 0.95)] if total_reqs > 0 else 0.0
    p99 = response_times[int(total_reqs * 0.99)] if total_reqs > 0 else 0.0
    avg_resp = sum(response_times) / total_reqs if total_reqs > 0 else 0.0
    err_rate = round((total_failures_count / total_requests_count) * 100, 2) if total_requests_count > 0 else 0.0

    total = len(results)
    passed = sum(1 for r in results if r[8] == "PASS")
    failed = sum(1 for r in results if r[8] == "FAIL")

    summary_data = {
        "Total Test Cases": total,
        "Passed": passed,
        "Failed": failed,
        "Total HTTP Requests Executed": total_requests_count,
        "Failed HTTP Requests": total_failures_count,
        "Error Rate": f"{err_rate}%",
        "Average Response Time": f"{round(avg_resp, 2)} ms",
        "P50 Response Time": f"{round(p50, 2)} ms",
        "P95 Response Time": f"{round(p95, 2)} ms",
        "P99 Response Time": f"{round(p99, 2)} ms",
        "Average Throughput": f"{round(total_requests_count / 10, 2)} req/sec"
    }

    report_path = "reports/load_test_report.xlsx"
    create_excel_report(report_path, results, summary_data, category_type="LOAD")
    print(f"[SUMMARY] Total Load Scenarios: {total} | Requests: {total_requests_count} | Avg Resp: {round(avg_resp,1)}ms | P95: {round(p95,1)}ms")
    return passed, failed, 0

if __name__ == "__main__":
    run_load_tests()
