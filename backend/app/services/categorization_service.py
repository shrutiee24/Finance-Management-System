import os
import re
import pickle
import numpy as np
from typing import Tuple, Dict, Any, List
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support

# Rule-based deterministic dictionary for Indian financial ecosystem
RULE_BASED_KEYWORDS: Dict[str, List[str]] = {
    "Food & Dining": [
        "swiggy", "zomato", "canteen", "cafe", "restaurant", "starbucks", 
        "mcdonald", "burger", "dominos", "pizza", "kfc", "dhabha", "chai", 
        "tea stall", "eatfit", "subway", "haldiram", "biryani", "food", "dining"
    ],
    "Groceries": [
        "blinkit", "zepto", "bigbasket", "instamart", "dmart", "reliance fresh", 
        "spencer", "supermarket", "kirana", "nature basket", "vegetables", "milk", "groceries"
    ],
    "Transportation": [
        "uber", "ola", "rapido", "metro", "irctc", "railway", "petrol", "fuel", 
        "hpcl", "bpcl", "indianoil", "toll", "fastag", "auto", "cab", "bus", "redbus"
    ],
    "Shopping": [
        "amazon", "flipkart", "myntra", "meesho", "ajio", "zara", "h&m", "retail", 
        "mall", "clothing", "electronics", "croma", "reliance digital", "tata cliq"
    ],
    "Bills & Utilities": [
        "electricity", "bescom", "tata power", "water bill", "gas", "indane", 
        "bharat gas", "recharge", "airtel", "jio", "vodafone", "vi", "broadband", 
        "wifi", "act fibernet", "utility"
    ],
    "Entertainment": [
        "netflix", "spotify", "hotstar", "amazon prime", "bookmyshow", "pvr", 
        "inox", "cinema", "theatre", "movie", "playstation", "steam", "gaming"
    ],
    "Education": [
        "college", "tuition", "university", "school fee", "exam fee", "books", 
        "stationery", "udemy", "coursera", "cengage", "xerox", "library", "cep project"
    ],
    "Healthcare": [
        "apollo", "pharmacy", "medical", "hospital", "clinic", "doctor", 
        "chemist", "1mg", "netmeds", "pharmeasy", "pathology", "diagnostic"
    ],
    "Rent": [
        "rent", "house rent", "pg fee", "hostel fee", "landlord", "maintenance"
    ],
    "Income": [
        "salary", "payroll", "stipend", "scholarship", "dividend", "interest credited", 
        "cashback", "refund", "freelance", "bonus"
    ],
    "Savings & Investments": [
        "zerodha", "groww", "mutual fund", "sip", "fixed deposit", "recurring deposit", 
        "ppf", "nps", "gold", "stocks"
    ],
    "Subscriptions": [
        "gym", "fitness", "apple", "google storage", "cloud", "canva", "medium", 
        "chatgpt", "subscription"
    ]
}

# Synthetic dataset generator for training ML model
SYNTHETIC_DATASET = [
    # Food & Dining
    ("Swiggy Order Bangalore IN", "Food & Dining"),
    ("Zomato Online Delivery New Delhi", "Food & Dining"),
    ("Campus College Canteen Payment", "Food & Dining"),
    ("Starbucks Coffee Indiranagar", "Food & Dining"),
    ("McDonalds Drive Thru Mumbai", "Food & Dining"),
    ("Dominos Pizza UPI order", "Food & Dining"),
    ("Chai Point breakfast tea", "Food & Dining"),
    ("EatFit Healthy Lunch Sub", "Food & Dining"),
    ("Haldirams Sweets and Snacks", "Food & Dining"),
    ("Biryani Blues dinner payment", "Food & Dining"),
    ("KFC Chicken Meal UPI", "Food & Dining"),
    ("Cafe Coffee Day Express", "Food & Dining"),

    # Groceries
    ("Blinkit 10min grocery delivery", "Groceries"),
    ("Zepto Instant Groceries milk vegetables", "Groceries"),
    ("BigBasket Supermarket weekly cart", "Groceries"),
    ("Swiggy Instamart fruits and dairy", "Groceries"),
    ("DMart Superstore retail billing", "Groceries"),
    ("Reliance Fresh vegetable mart", "Groceries"),
    ("Local Kirana Store provisions", "Groceries"),
    ("Nature Basket organic vegetables", "Groceries"),

    # Transportation
    ("Uber India Systems Ride", "Transportation"),
    ("Ola Cabs Auto Fare UPI", "Transportation"),
    ("Rapido Bike Taxi commute", "Transportation"),
    ("Namma Metro Card Recharge", "Transportation"),
    ("IRCTC Train Ticket booking", "Transportation"),
    ("Indian Oil Petrol Pump fuel debit", "Transportation"),
    ("Bharat Petroleum HPCL gas fill", "Transportation"),
    ("NHAI Fastag Toll Plaza auto debit", "Transportation"),
    ("Redbus Intercity bus ticket", "Transportation"),

    # Shopping
    ("Amazon India Marketplace purchase", "Shopping"),
    ("Flipkart Internet Pvt Ltd electronics", "Shopping"),
    ("Myntra Fashion wear shoes and apparel", "Shopping"),
    ("Ajio Online Trends clothing", "Shopping"),
    ("Zara Retail apparel purchase", "Shopping"),
    ("H&M Mall of India billing", "Shopping"),
    ("Croma Electronics laptop accessory", "Shopping"),
    ("Reliance Digital headphones", "Shopping"),

    # Bills & Utilities
    ("BESCOM Electricity bill online payment", "Bills & Utilities"),
    ("Tata Power distribution monthly bill", "Bills & Utilities"),
    ("Airtel Prepaid Mobile Recharge", "Bills & Utilities"),
    ("Jio Infocomm 5G fiber recharge", "Bills & Utilities"),
    ("ACT Fibernet broadband bill", "Bills & Utilities"),
    ("Indane LPG cylinder refill booking", "Bills & Utilities"),
    ("Municipal Corporation water utility bill", "Bills & Utilities"),

    # Entertainment
    ("Netflix India monthly subscription", "Entertainment"),
    ("Spotify Premium Family plan", "Entertainment"),
    ("BookMyShow Movie Tickets PVR", "Entertainment"),
    ("Disney Hotstar annual vip", "Entertainment"),
    ("Amazon Prime Video membership", "Entertainment"),
    ("Steam Games purchase counterstrike", "Entertainment"),

    # Education
    ("University Semester Exam Registration Fee", "Education"),
    ("Engineering College Hostel & Tuition Fee", "Education"),
    ("Coursera Course Specialization", "Education"),
    ("Udemy Tech Course full stack python", "Education"),
    ("College Library Book fine", "Education"),
    ("Stationery World note books and print", "Education"),

    # Healthcare
    ("Apollo Pharmacy medicines debit", "Healthcare"),
    ("Medplus Chemist prescription drugs", "Healthcare"),
    ("1mg Healthcare diagnostic lab test", "Healthcare"),
    ("Dr Lal PathLabs blood investigation", "Healthcare"),
    ("City Clinic dental consultation", "Healthcare"),

    # Rent
    ("Monthly Apartment Rent to Landlord", "Rent"),
    ("Stanza Living PG accommodation fee", "Rent"),
    ("Hostel Room Rent maintenance deposit", "Rent"),

    # Income
    ("Salary Credit Infosys Ltd Tech", "Income"),
    ("Monthly Stipend Internship Credit", "Income"),
    ("National Merit Scholarship Direct Benefit", "Income"),
    ("Freelance Web Design Client Payout", "Income"),
    ("Bank Interest Credited quarterly", "Income"),
    ("Amazon Pay Cashback credited", "Income"),

    # Savings & Investments
    ("Zerodha Broking Equity SIP debit", "Savings & Investments"),
    ("Groww Mutual Fund Direct plan", "Savings & Investments"),
    ("Recurring Deposit Monthly transfer", "Savings & Investments"),
    ("Sovereign Gold Bond digital investment", "Savings & Investments"),

    # Subscriptions
    ("Cult.fit Gym and fitness pass", "Subscriptions"),
    ("Google One 100GB cloud storage", "Subscriptions"),
    ("Apple iCloud monthly storage", "Subscriptions"),
    ("ChatGPT Plus OpenAI subscription", "Subscriptions"),
]

class TransactionCategorizer:
    def __init__(self):
        self.vectorizer: Optional[TfidfVectorizer] = None
        self.model: Optional[LogisticRegression] = None
        self.metrics: Dict[str, Any] = {}
        self.model_path = os.path.join(os.path.dirname(__file__), "..", "data", "categorizer_model.pkl")
        self._initialize_model()

    def _clean_text(self, text: str) -> str:
        text = text.lower()
        text = re.sub(r"[^a-zA-Z0-9\s]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    def _initialize_model(self):
        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        if os.path.exists(self.model_path):
            try:
                with open(self.model_path, "rb") as f:
                    data = pickle.load(f)
                    self.vectorizer = data["vectorizer"]
                    self.model = data["model"]
                    self.metrics = data.get("metrics", {})
                    return
            except Exception:
                pass
        self.train_model(SYNTHETIC_DATASET)

    def train_model(self, dataset: List[Tuple[str, str]]):
        texts = [self._clean_text(item[0]) for item in dataset]
        labels = [item[1] for item in dataset]

        # Use train/test split (80/20) with random_state for reproducibility
        X_train, X_test, y_train, y_test = train_test_split(
            texts, labels, test_size=0.25, random_state=42, stratify=labels
        )

        vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1, sublinear_tf=True)
        X_train_vec = vectorizer.fit_transform(X_train)
        X_test_vec = vectorizer.transform(X_test)

        model = LogisticRegression(max_iter=500, C=1.5, random_state=42)
        model.fit(X_train_vec, y_train)

        # Evaluation
        y_pred = model.predict(X_test_vec)
        acc = float(accuracy_score(y_test, y_pred))
        precision, recall, f1, _ = precision_recall_fscore_support(y_test, y_pred, average="weighted", zero_division=0)

        self.vectorizer = vectorizer
        self.model = model
        self.metrics = {
            "accuracy": round(acc, 4),
            "precision": round(float(precision), 4),
            "recall": round(float(recall), 4),
            "f1_score": round(float(f1), 4),
            "training_samples": len(texts),
            "classes": [str(c) for c in model.classes_]
        }

        with open(self.model_path, "wb") as f:
            pickle.dump({
                "vectorizer": self.vectorizer,
                "model": self.model,
                "metrics": self.metrics
            }, f)

    def categorize(self, raw_description: str) -> Tuple[str, float, str]:
        cleaned = self._clean_text(raw_description)

        # Step 1: Rule-based fast deterministic classification
        for category, keywords in RULE_BASED_KEYWORDS.items():
            for kw in keywords:
                # word boundary match or clean substring
                if re.search(r"\b" + re.escape(kw) + r"\b", cleaned) or kw in cleaned:
                    return category, 0.98, "rules"

        # Step 2: Machine Learning classification
        if self.model and self.vectorizer:
            vec = self.vectorizer.transform([cleaned])
            probs = self.model.predict_proba(vec)[0]
            max_idx = np.argmax(probs)
            confidence = float(probs[max_idx])
            predicted_class = str(self.model.classes_[max_idx])

            # If confidence is strong, return ML classification
            if confidence >= 0.40:
                return predicted_class, round(confidence, 2), "ml_model"
            else:
                return "Other", round(confidence, 2), "ml_model_low_confidence"

        return "Other", 0.50, "fallback"

    def get_metrics(self) -> Dict[str, Any]:
        return self.metrics

# Singleton instance
categorizer = TransactionCategorizer()
