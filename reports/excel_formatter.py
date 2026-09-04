import os
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def create_excel_report(filename, results, summary_data, category_type="API"):
    """
    Generates a professional 2-sheet Excel workbook:
    Sheet 1: Test Results
    Sheet 2: Summary
    """
    os.makedirs(os.path.dirname(filename), exist_ok=True)
    wb = Workbook()
    
    # Setup Styles
    navy_header_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
    header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    data_font = Font(name="Segoe UI", size=10)
    bold_font = Font(name="Segoe UI", size=10, bold=True)
    title_font = Font(name="Segoe UI", size=14, bold=True, color="1F4E78")
    
    thin_border = Border(
        left=Side(style='thin', color='D9D9D9'),
        right=Side(style='thin', color='D9D9D9'),
        top=Side(style='thin', color='D9D9D9'),
        bottom=Side(style='thin', color='D9D9D9')
    )

    pass_fill = PatternFill(start_color="D9EAD3", end_color="D9EAD3", fill_type="solid")
    fail_fill = PatternFill(start_color="F4CCCC", end_color="F4CCCC", fill_type="solid")
    warn_fill = PatternFill(start_color="FFF2CC", end_color="FFF2CC", fill_type="solid")
    
    # -------------------------------------------------------------
    # SHEET 1: TEST RESULTS
    # -------------------------------------------------------------
    ws1 = wb.active
    ws1.title = "Test Results"
    ws1.views.sheetView[0].showGridLines = True
    
    if category_type == "LOAD":
        headers = [
            "Test Case ID", "Category", "Description", "Target Endpoint", 
            "Method/Scenario", "Concurrency / VUsers", "Expected Result", 
            "Actual Result", "Status", "Response Time (ms)", "Throughput (req/s)", 
            "Error Details", "Timestamp"
        ]
    elif category_type == "VULNERABILITY":
        headers = [
            "Test Case ID", "Vulnerability Category", "Description", "Target Endpoint", 
            "Payload / Technique", "Expected Security Behavior", "Actual Result", 
            "Status", "Severity", "Execution Time (ms)", "Error Details", "Timestamp"
        ]
    elif category_type == "SELENIUM":
        headers = [
            "Test Case ID", "Module / Flow", "Description", "Target Page / Route", 
            "Action / Scenario", "Input Data", "Expected Result", "Actual Result", 
            "Status", "Browser", "Execution Time (ms)", "Error Details", "Timestamp"
        ]
    else: # API
        headers = [
            "Test Case ID", "Category", "Description", "Target Endpoint", 
            "Method", "Input / Payload", "Expected Result", "Actual Result", 
            "Status Code", "Status", "Response Time (ms)", "Error Details", "Timestamp"
        ]

    ws1.append(headers)
    for col_num, h in enumerate(headers, 1):
        cell = ws1.cell(row=1, column=col_num)
        cell.fill = navy_header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    
    ws1.row_dimensions[1].height = 28
    
    for row_idx, r in enumerate(results, 2):
        ws1.append(r)
        ws1.row_dimensions[row_idx].height = 20
        status_val = str(r[8] if len(r) > 8 else "").upper()
        
        for col_num in range(1, len(r) + 1):
            cell = ws1.cell(row=row_idx, column=col_num)
            cell.font = data_font
            cell.border = thin_border
            
            # Alignments
            if col_num in [1, 5, 9, 10]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center")
                
            # Status styling
            if "PASS" in status_val:
                if col_num in [8, 9, 10]:
                    cell.fill = pass_fill
            elif "FAIL" in status_val or "ERROR" in status_val:
                if col_num in [8, 9, 10]:
                    cell.fill = fail_fill
            elif "WARN" in status_val or "N/A" in status_val or "SKIP" in status_val:
                if col_num in [8, 9, 10]:
                    cell.fill = warn_fill

    ws1.freeze_panes = "A2"
    ws1.auto_filter.ref = ws1.dimensions
    
    # Auto-fit column widths
    for col in ws1.columns:
        max_len = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            val_str = str(cell.value or "")
            if len(val_str) > max_len:
                max_len = len(val_str)
        ws1.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 50)

    # -------------------------------------------------------------
    # SHEET 2: SUMMARY
    # -------------------------------------------------------------
    ws2 = wb.create_sheet(title="Summary")
    ws2.views.sheetView[0].showGridLines = True
    
    ws2.cell(row=1, column=1, value=f"CivicCare {category_type} Testing Executive Summary").font = title_font
    
    summary_headers = ["Metric Parameter", "Value"]
    ws2.append([])
    ws2.append(summary_headers)
    for c_idx, h in enumerate(summary_headers, 1):
        cell = ws2.cell(row=3, column=c_idx)
        cell.fill = navy_header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")
    
    row_counter = 4
    for k, v in summary_data.items():
        ws2.cell(row=row_counter, column=1, value=k).font = bold_font
        ws2.cell(row=row_counter, column=1).border = thin_border
        
        v_cell = ws2.cell(row=row_counter, column=2, value=v)
        v_cell.font = data_font
        v_cell.border = thin_border
        v_cell.alignment = Alignment(horizontal="center" if isinstance(v, (int, float)) else "left", vertical="center")
        row_counter += 1
        
    for col in ws2.columns:
        max_len = 0
        col_letter = get_column_letter(col[0].column)
        for cell in col:
            val_str = str(cell.value or "")
            if len(val_str) > max_len:
                max_len = len(val_str)
        ws2.column_dimensions[col_letter].width = max(max_len + 4, 25)

    wb.save(filename)
    print(f"[EXCEL REPORT GENERATED] {filename}")
