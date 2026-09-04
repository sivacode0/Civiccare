import traceback
import test_phase6_final_system_audit as audit

def run_all():
    print("==================================================")
    print("     CIVICCARE PHASE 6 SYSTEM AUDIT RUNNER       ")
    print("==================================================")
    
    inst = audit.TestFinalSystemAudit()
    try:
        inst.setUpClass()
        print("[OK] Database and Test Fixtures Initialized.")
    except Exception as e:
        print("[FAIL] Setup Failed:", e)
        print(traceback.format_exc())
        return

    test_methods = [m for m in dir(inst) if m.startswith('test_')]
    passed = 0
    failed = 0
    results = []

    for method_name in sorted(test_methods):
        try:
            method = getattr(inst, method_name)
            method()
            results.append((method_name, "PASSED", None))
            passed += 1
        except Exception as e:
            results.append((method_name, "FAILED", str(e)))
            failed += 1

    try:
        inst.tearDownClass()
    except Exception as e:
        pass

    out_lines = []
    out_lines.append("==================================================")
    out_lines.append("                FINAL AUDIT SUMMARY               ")
    out_lines.append("==================================================")
    for name, status, err in results:
        out_lines.append(f"[{status}] {name}")
        if err:
            out_lines.append(f"   --> Error: {err}")
    out_lines.append("--------------------------------------------------")
    out_lines.append(f"Total: {len(test_methods)} | Passed: {passed} | Failed: {failed}")
    out_lines.append("==================================================")

    res_str = "\n".join(out_lines)
    print(res_str)
    with open("test_results.txt", "w", encoding="utf-8") as f:
        f.write(res_str)

if __name__ == "__main__":
    run_all()
