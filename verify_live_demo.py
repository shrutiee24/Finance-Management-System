import sys
sys.stdout.reconfigure(encoding='utf-8')
import httpx
import json
from decimal import Decimal

def run_live_verification():
    print("=" * 70)
    print("FINMATE AI — END-TO-END DEMO VERIFICATION")
    print("=" * 70)

    # 1. Health Checks
    print("\n[1/7] Checking Services Health...")
    with httpx.Client(timeout=5.0) as client:
        b_res = client.get("http://127.0.0.1:8000/health")
        s_res = client.get("http://127.0.0.1:8001/health")
        f_res = client.get("http://127.0.0.1:5173")
        assert b_res.status_code == 200, "Backend offline"
        assert s_res.status_code == 200, "Simulator offline"
        assert f_res.status_code == 200, "Frontend offline"
        print("  - Backend: OK (200)")
        print("  - Banking Simulator: OK (200)")
        print("  - Frontend Dev Server: OK (200)")

    # 2. Authenticate as Demo Student
    print("\n[2/7] Authenticating as Demo Student (demo@finmate.ai)...")
    with httpx.Client(timeout=5.0) as client:
        auth_res = client.post("http://127.0.0.1:8000/api/v1/auth/login", json={
            "email": "demo@finmate.ai",
            "password": "password123"
        })
        assert auth_res.status_code == 200, f"Login failed: {auth_res.text}"
        token = auth_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        user = auth_res.json()["user"]
        print(f"  - Logged in as: {user['full_name']} ({user['email']})")

    # 3. Fetch Dashboard Summary
    print("\n[3/7] Fetching Financial Dashboard Overview...")
    with httpx.Client(timeout=5.0) as client:
        dash_res = client.get("http://127.0.0.1:8000/api/v1/dashboard/summary", headers=headers)
        assert dash_res.status_code == 200, "Dashboard fetch failed"
        summary = dash_res.json()
        print(f"  - Total Balance: ₹{summary['total_balance']:,.2f}")
        print(f"  - Monthly Income: ₹{summary['monthly_income']:,.2f}")
        print(f"  - Monthly Expenses: ₹{summary['monthly_expenses']:,.2f}")
        print(f"  - Net Savings: ₹{summary['monthly_savings']:,.2f} ({summary['savings_rate']}%)")
        print(f"  - Budget Usage: {summary['budget_usage_pct']}%")
        print(f"  - Connected Demo Accounts: {summary['connected_demo_accounts']}")
        print(f"  - Categories tracked: {len(summary['category_distribution'])}")

    # 4. Simulate a Transaction in the Banking Simulator
    print("\n[4/7] Simulating ₹500 UPI Payment in Banking Simulator...")
    with httpx.Client(timeout=5.0) as client:
        sim_res = client.post("http://127.0.0.1:8001/api/v1/demo/transactions", json={
            "bank_account_id": "SIM-HDFC-202",
            "amount": 500.00,
            "type": "debit",
            "description": "UPI-SWIGGY-COLLEGE-CANTEEN",
            "payment_mode": "UPI"
        })
        assert sim_res.status_code == 200, f"Simulation failed: {sim_res.text}"
        sim_data = sim_res.json()["transaction"]
        print(f"  - Bank Transaction Created: ID #{sim_data['id']}")
        print(f"  - Reference: {sim_data['reference_number']}")
        print(f"  - Description: {sim_data['description']}")
        print(f"  - New Bank Balance: ₹{sim_data['balance_after']:,.2f}")
        print(f"  - Webhook Dispatched: {sim_data['synced_to_finmate']}")

    # 5. Verify Automatic Synchronization & AI Categorization
    print("\n[5/7] Verifying FinMate Auto-Sync & AI Classification...")
    with httpx.Client(timeout=5.0) as client:
        # Check latest transactions in FinMate
        txs_res = client.get("http://127.0.0.1:8000/api/v1/transactions?limit=5", headers=headers)
        assert txs_res.status_code == 200
        recent = txs_res.json()
        matched = next((t for t in recent if t["description"] == "UPI-SWIGGY-COLLEGE-CANTEEN"), None)
        assert matched is not None, "Transaction was not synchronized!"
        print(f"  - Transaction automatically detected in FinMate!")
        print(f"  - Synchronized FinMate Tx ID: #{matched['id']}")
        print(f"  - AI Category: {matched['category']}")
        print(f"  - AI Confidence Score: {matched['confidence_score'] * 100}%")

    # 6. Ask FinMate Assistant (Chatbot with Ground-Truth Tools)
    print("\n[6/7] Interacting with FinMate AI Assistant...")
    with httpx.Client(timeout=10.0) as client:
        chat_res = client.post("http://127.0.0.1:8000/api/v1/chat/message", json={
            "message": "How much money did I spend this month and what is my highest category?"
        }, headers=headers)
        assert chat_res.status_code == 200, f"Chat failed: {chat_res.text}"
        chat_data = chat_res.json()
        print("  - FinMate Assistant Response Preview:")
        for line in chat_data["reply"].split("\n")[:8]:
            print(f"    {line}")
        print(f"  - Executed Tools: {[t['name'] for t in chat_data['executed_tools']]}")

    # 7. Run What-If Prospective Purchase Simulator
    print("\n[7/7] Running What-If Purchase Simulator (₹4,500)...")
    with httpx.Client(timeout=5.0) as client:
        whatif_res = client.post("http://127.0.0.1:8000/api/v1/ai/what-if", json={
            "item_name": "Mechanical Keyboard & Mouse Combo",
            "amount": 4500.00,
            "category": "Shopping"
        }, headers=headers)
        assert whatif_res.status_code == 200
        wi = whatif_res.json()
        print(f"  - Proposed Item: {wi['item_name']} (₹{float(wi['amount']):,.2f})")
        print(f"  - Can Afford: {wi['can_afford']}")
        print(f"  - Impact Level: {wi['impact_level'].upper()}")
        print(f"  - Post-Purchase Balance: ₹{float(wi['balance_after_purchase']):,.2f}")
        print(f"  - Recommendation: {wi['recommendation']}")

    print("\n" + "=" * 70)
    print("[SUCCESS] ALL 7 LIVE CEP DEMONSTRATION WORKFLOWS FULLY VERIFIED!")
    print("=" * 70)

if __name__ == "__main__":
    run_live_verification()
