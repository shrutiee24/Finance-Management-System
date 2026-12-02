from datetime import datetime, timezone, timedelta
from decimal import Decimal
import random
from backend.app.core.database import SessionLocal, Base, engine
from backend.app.core.security import get_password_hash
from backend.app.models.models import (
    User, Account, Transaction, Budget, SavingsGoal, RecurringPayment
)
from backend.app.services.categorization_service import categorizer

def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Check if demo user already exists
        user = db.query(User).filter(User.email == "demo@finmate.ai").first()
        if not user:
            print("Creating demo user Aarav Sharma (demo@finmate.ai)...")
            user = User(
                email="demo@finmate.ai",
                full_name="Aarav Sharma",
                hashed_password=get_password_hash("password123"),
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        # Clear existing demo data to ensure a clean state
        db.query(Transaction).filter(Transaction.user_id == user.id).delete()
        db.query(Budget).filter(Budget.user_id == user.id).delete()
        db.query(SavingsGoal).filter(SavingsGoal.user_id == user.id).delete()
        db.query(RecurringPayment).filter(RecurringPayment.user_id == user.id).delete()
        db.query(Account).filter(Account.user_id == user.id).delete()
        db.commit()

        print("Seeding accounts...")
        acc1 = Account(
            user_id=user.id,
            account_name="HDFC Salary & UPI Account",
            bank_name="HDFC Bank",
            account_number_masked="•••• 9012",
            account_type="Savings",
            balance=Decimal("68250.00"),
            currency="INR",
            is_synced=True,
            sync_source="simulated",
            bank_account_id="SIM-HDFC-202",
            last_synced_at=datetime.now(timezone.utc)
        )
        acc2 = Account(
            user_id=user.id,
            account_name="SBI Student Savings Account",
            bank_name="State Bank of India",
            account_number_masked="•••• 4829",
            account_type="Savings",
            balance=Decimal("45500.00"),
            currency="INR",
            is_synced=True,
            sync_source="simulated",
            bank_account_id="SIM-SBI-101",
            last_synced_at=datetime.now(timezone.utc)
        )
        acc3 = Account(
            user_id=user.id,
            account_name="ICICI Amazon Pay Credit Card",
            bank_name="ICICI Bank",
            account_number_masked="•••• 3301",
            account_type="Credit Card",
            balance=Decimal("12400.00"),
            currency="INR",
            is_synced=True,
            sync_source="simulated",
            bank_account_id="SIM-ICICI-303",
            last_synced_at=datetime.now(timezone.utc)
        )
        db.add_all([acc1, acc2, acc3])
        db.commit()
        db.refresh(acc1)
        db.refresh(acc2)
        db.refresh(acc3)

        print("Seeding transactions across past 60 days...")
        now = datetime.now(timezone.utc)
        
        sample_items = [
            ("Infosys Tech Monthly Salary", Decimal("72000.00"), "credit", "Income", acc1.id, 25),
            ("Infosys Tech Monthly Salary", Decimal("72000.00"), "credit", "Income", acc1.id, 55),
            ("National Merit Scholarship Credit", Decimal("10000.00"), "credit", "Income", acc2.id, 40),
            
            # Food & Dining
            ("UPI-Swiggy-Bangalore Gourmet", Decimal("480.00"), "debit", "Food & Dining", acc1.id, 1),
            ("Zomato Delivery Pizza Feast", Decimal("720.00"), "debit", "Food & Dining", acc1.id, 3),
            ("College Canteen Lunch & Chai", Decimal("180.00"), "debit", "Food & Dining", acc2.id, 5),
            ("Starbucks Coffee Koramangala", Decimal("390.00"), "debit", "Food & Dining", acc3.id, 8),
            ("Dominos Pizza Treat", Decimal("650.00"), "debit", "Food & Dining", acc1.id, 12),
            ("Chai Point Snacks", Decimal("220.00"), "debit", "Food & Dining", acc2.id, 15),
            ("Haldirams Sweets and Thali", Decimal("840.00"), "debit", "Food & Dining", acc1.id, 20),
            ("KFC Meal Box", Decimal("550.00"), "debit", "Food & Dining", acc3.id, 26),

            # Groceries
            ("Blinkit 10-min groceries", Decimal("680.00"), "debit", "Groceries", acc1.id, 2),
            ("DMart Supermarket monthly haul", Decimal("3400.00"), "debit", "Groceries", acc2.id, 10),
            ("Zepto Daily dairy & veggies", Decimal("420.00"), "debit", "Groceries", acc1.id, 14),
            ("Nature Basket organic produce", Decimal("1150.00"), "debit", "Groceries", acc3.id, 22),

            # Transportation
            ("Uber Ride to Tech Park", Decimal("320.00"), "debit", "Transportation", acc1.id, 2),
            ("Ola Auto ride to metro", Decimal("110.00"), "debit", "Transportation", acc2.id, 4),
            ("Indian Oil Petrol Pump fuel", Decimal("1500.00"), "debit", "Transportation", acc1.id, 9),
            ("Namma Metro card reload", Decimal("500.00"), "debit", "Transportation", acc2.id, 16),
            ("Uber Trip from Airport", Decimal("780.00"), "debit", "Transportation", acc1.id, 24),

            # Shopping
            ("Amazon India Wireless Keyboard", Decimal("2299.00"), "debit", "Shopping", acc3.id, 6),
            ("Myntra Fashion Sneakers", Decimal("3199.00"), "debit", "Shopping", acc3.id, 17),
            ("Croma Electronics USB-C Hub", Decimal("1490.00"), "debit", "Shopping", acc3.id, 28),

            # Bills & Utilities
            ("BESCOM Electricity Bill", Decimal("1850.00"), "debit", "Bills & Utilities", acc1.id, 7),
            ("Airtel 5G Postpaid Recharge", Decimal("699.00"), "debit", "Bills & Utilities", acc1.id, 11),
            ("Indane Gas LPG cylinder refill", Decimal("920.00"), "debit", "Bills & Utilities", acc2.id, 19),

            # Entertainment
            ("Netflix Monthly Subscription", Decimal("649.00"), "debit", "Entertainment", acc3.id, 4),
            ("Spotify Family Premium", Decimal("179.00"), "debit", "Entertainment", acc3.id, 10),
            ("BookMyShow IMAX movie tickets", Decimal("860.00"), "debit", "Entertainment", acc1.id, 18),

            # Education
            ("College CEP Project Cloud Fee", Decimal("1250.00"), "debit", "Education", acc2.id, 13),
            ("Udemy Machine Learning Bootcamp", Decimal("799.00"), "debit", "Education", acc1.id, 21),
            ("Engineering Books and Xerox", Decimal("450.00"), "debit", "Education", acc2.id, 27),

            # Healthcare
            ("Apollo Pharmacy Medicines", Decimal("620.00"), "debit", "Healthcare", acc1.id, 15),
            ("1mg Diagnostic Lab Test", Decimal("1200.00"), "debit", "Healthcare", acc2.id, 32),

            # Savings & Investments
            ("Zerodha Nifty 50 Index SIP", Decimal("5000.00"), "debit", "Savings & Investments", acc1.id, 5),
            ("Groww Smallcap Fund SIP", Decimal("3000.00"), "debit", "Savings & Investments", acc1.id, 10),
        ]

        for desc, amt, tx_type, cat, acc_id, days_ago in sample_items:
            tx_dt = now - timedelta(days=days_ago, hours=random.randint(1, 12))
            t = Transaction(
                user_id=user.id,
                account_id=acc_id,
                date=tx_dt,
                description=desc,
                raw_description=desc,
                amount=amt,
                type=tx_type,
                category=cat,
                is_categorized_by_ai=True,
                confidence_score=0.98,
                user_confirmed_category=True,
                bank_transaction_id=f"SEED-{random.randint(100000, 999999)}"
            )
            db.add(t)

        print("Seeding monthly budgets...")
        cur_my = f"{now.year}-{now.month:02d}"
        budget_configs = [
            ("Food & Dining", Decimal("9000.00")),
            ("Groceries", Decimal("6000.00")),
            ("Transportation", Decimal("4000.00")),
            ("Shopping", Decimal("6000.00")),
            ("Bills & Utilities", Decimal("3500.00")),
            ("Entertainment", Decimal("2500.00")),
            ("Education", Decimal("3000.00")),
        ]
        for cat, limit in budget_configs:
            b = Budget(
                user_id=user.id,
                category=cat,
                monthly_limit=limit,
                month_year=cur_my,
                alert_threshold=0.80
            )
            db.add(b)

        print("Seeding savings goals...")
        g1 = SavingsGoal(
            user_id=user.id,
            title="Emergency Cash Buffer",
            target_amount=Decimal("50000.00"),
            current_amount=Decimal("35000.00"),
            target_date="2027-04-30",
            category="Emergency Fund",
            icon="shield-check",
            color="#10B981",
            status="in_progress"
        )
        g2 = SavingsGoal(
            user_id=user.id,
            title="MacBook Pro for AI Research",
            target_amount=Decimal("120000.00"),
            current_amount=Decimal("78000.00"),
            target_date="2027-09-30",
            category="Electronics",
            icon="laptop",
            color="#3B82F6",
            status="in_progress"
        )
        g3 = SavingsGoal(
            user_id=user.id,
            title="Goa College Trip",
            target_amount=Decimal("15000.00"),
            current_amount=Decimal("12500.00"),
            target_date="2026-12-25",
            category="Travel",
            icon="plane",
            color="#F59E0B",
            status="in_progress"
        )
        db.add_all([g1, g2, g3])

        print("Seeding recurring payments...")
        r1 = RecurringPayment(
            user_id=user.id,
            title="Netflix Premium Plan",
            category="Entertainment",
            amount=Decimal("649.00"),
            frequency="monthly",
            next_due_date=now + timedelta(days=12),
            is_active=True
        )
        r2 = RecurringPayment(
            user_id=user.id,
            title="Spotify Family",
            category="Entertainment",
            amount=Decimal("179.00"),
            frequency="monthly",
            next_due_date=now + timedelta(days=18),
            is_active=True
        )
        r3 = RecurringPayment(
            user_id=user.id,
            title="Airtel Xstream Fiber",
            category="Bills & Utilities",
            amount=Decimal("999.00"),
            frequency="monthly",
            next_due_date=now + timedelta(days=5),
            is_active=True
        )
        r4 = RecurringPayment(
            user_id=user.id,
            title="Cult.fit Gym & Fitness",
            category="Subscriptions",
            amount=Decimal("1500.00"),
            frequency="monthly",
            next_due_date=now + timedelta(days=22),
            is_active=True
        )
        db.add_all([r1, r2, r3, r4])

        db.commit()
        print("[SUCCESS] Demo database seeding completed successfully!")
        print("Demo Account Credentials: demo@finmate.ai / password123")
    finally:
        db.close()

if __name__ == "__main__":
    seed()
