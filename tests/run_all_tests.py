import os
import sys
import time
import subprocess

def main():
    print("==========================================================")
    print(" CIVICCARE AUTOMATED 1,200 TEST CASE EXECUTION HARNESS   ")
    print("==========================================================")
    
    # Verify or start test backend server
    test_url = os.getenv("CIVICCARE_TEST_API_URL", "http://127.0.0.1:3001")
    server_proc = None

    try:
        import requests
        r = requests.get(f"{test_url}/health", timeout=2)
        print(f"[TEST HARNESS] Server already running at {test_url}")
    except Exception:
        print(f"[TEST HARNESS] Starting isolated backend on port 3001...")
        env = os.environ.copy()
        env["DATABASE_URL"] = os.getenv("DATABASE_URL", "sqlite:///./test_ci.db")
        server_proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "3001"],
            env=env
        )
        time.sleep(4)

    # Add project root to sys.path
    root_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
    sys.path.insert(0, root_dir)

    try:
        print("\n--> Step 1/4: Running 300 API Test Cases...")
        from tests.api.test_api_suite import run_api_tests
        run_api_tests()

        print("\n--> Step 2/4: Running 300 Browser / UI Test Cases...")
        from tests.selenium.test_browser_suite import run_selenium_browser_tests
        run_selenium_browser_tests()

        print("\n--> Step 3/4: Running 300 Load & Performance Test Cases...")
        from tests.load.test_load_suite import run_load_tests
        run_load_tests()

        print("\n--> Step 4/4: Running 300 Security & Vulnerability Test Cases...")
        from tests.security.test_security_suite import run_security_vulnerability_tests
        run_security_vulnerability_tests()

        print("\n==========================================================")
        print(" SUCCESS: ALL 1,200 TEST CASES EXECUTED & REPORTS GENERATED!")
        print(" Reports output directory: reports/")
        print("==========================================================")

    finally:
        if server_proc:
            print("[TEST HARNESS] Stopping isolated test server...")
            server_proc.terminate()

if __name__ == "__main__":
    main()
