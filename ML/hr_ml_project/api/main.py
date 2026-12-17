"""FastAPI endpoints consumed by backend/src/.../MlClientService.java."""
from __future__ import annotations

from datetime import date
from pathlib import Path
from typing import Any

import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder
from rag import rag_assistant

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
MODELS = ROOT / "models"
app = FastAPI(title="Employee Management ML Service", version="1.0.0")


def _train_classifier(csv_path: Path, target: str, exclude: set[str]) -> Pipeline:
    frame = pd.read_csv(csv_path)
    y = frame[target].astype(str)
    x = frame.drop(columns=[target, *[c for c in exclude if c in frame.columns]])
    categorical = x.select_dtypes(include=["object", "category", "bool"]).columns.tolist()
    numeric = [column for column in x.columns if column not in categorical]
    prep = ColumnTransformer([
        ("numeric", SimpleImputer(strategy="median"), numeric),
        ("categorical", Pipeline([
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("onehot", OneHotEncoder(handle_unknown="ignore")),
        ]), categorical),
    ])
    model = Pipeline([("prep", prep), ("classifier", RandomForestClassifier(
        n_estimators=160, min_samples_leaf=2, class_weight="balanced", random_state=42,
        n_jobs=-1,
    ))])
    model.fit(x, y)
    return model


def _load_or_train(path: Path, csv_path: Path, target: str, exclude: set[str]) -> Pipeline:
    # Legacy joblib files are retained. If an artifact was created with a missing
    # module/version, train a compatible pipeline from the checked-in dataset.
    try:
        import joblib
        model = joblib.load(path)
        if hasattr(model, "predict_proba") and hasattr(model, "feature_names_in_"):
            return model
    except Exception:
        pass
    return _train_classifier(csv_path, target, exclude)


attrition_model = _load_or_train(
    MODELS / "attrition.joblib", DATA / "hr_attrition.csv", "Attrition",
    {"EmployeeNumber", "EmployeeCount", "Over18", "StandardHours"},
)
fraud_model = _load_or_train(
    MODELS / "fraud.joblib", DATA / "invoices.csv", "is_fraud", set(),
)


def _predict(model: Pipeline, features: dict[str, Any], default_frame: pd.DataFrame) -> tuple[str, float]:
    cols = list(model.feature_names_in_)
    row = {name: features.get(name, default_frame[name].mode(dropna=True).iloc[0]
           if default_frame[name].dtype == "object" else default_frame[name].median()) for name in cols}
    values = pd.DataFrame([row], columns=cols)
    proba = model.predict_proba(values)[0]
    classes = [str(c) for c in model.classes_]
    positive = next((i for i, c in enumerate(classes) if c.lower() in {"yes", "1", "true"}), len(classes)-1)
    return classes[positive], float(proba[positive])


_hr_data = pd.read_csv(DATA / "hr_attrition.csv")
_invoice_data = pd.read_csv(DATA / "invoices.csv")


@app.get("/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "models": {"attrition": "ready", "fraud": "ready", "forecast": "ready"},
            "rag": rag_assistant.status()}


@app.post("/attrition/predict")
def predict_attrition(payload: dict[str, Any]) -> dict[str, Any]:
    features = payload.get("features", payload)
    label, probability = _predict(attrition_model, features, _hr_data)
    threshold = 0.5
    return {"predicted_to_leave": label.lower() == "yes" and probability >= threshold,
            "attrition_probability": probability, "threshold": threshold,
            "risk": "high" if probability >= 0.65 else "medium" if probability >= 0.35 else "low"}


@app.post("/employee/promotion-readiness")
def promotion_readiness(payload: dict[str, Any]) -> dict[str, Any]:
    f = payload.get("features", payload)
    performance = max(0, min(30, (float(f.get("PerformanceRating", 3)) - 1) * 15))
    time = max(0, min(25, float(f.get("YearsSinceLastPromotion", 0)) * 5))
    involvement = max(0, min(20, (float(f.get("JobInvolvement", 1)) - 1) * 10))
    training = max(0, min(25, float(f.get("TrainingTimesLastYear", 0)) * 5))
    score = round(performance + time + involvement + training)
    return {"score": score, "label": "ready" if score >= 70 else "developing" if score >= 45 else "not ready",
            "breakdown": {"performance": round(performance), "time_since_promotion": round(time),
                          "involvement": round(involvement), "training": round(training)}}


@app.post("/fraud/invoice")
def invoice_fraud(payload: dict[str, Any]) -> dict[str, Any]:
    values = {key: payload[key] for key in _invoice_data.columns
              if key != "is_fraud" and key in payload}
    # The dataset stores these as numeric binary indicators.
    values["is_weekend"] = int(bool(values.get("is_weekend", 0)))
    values["new_vendor"] = int(bool(values.get("new_vendor", 0)))
    _, probability = _predict(fraud_model, values, _invoice_data)
    amount = float(payload.get("amount", 0) or 0)
    mean = float(payload.get("vendor_mean_amount", 0) or 0)
    flags = []
    if mean > 0 and amount > mean * 2: flags.append("amount_above_vendor_average")
    if int(payload.get("hour", 12) or 0) < 6 or int(payload.get("hour", 12) or 0) > 21: flags.append("unusual_submission_hour")
    if bool(payload.get("new_vendor")): flags.append("new_vendor")
    if int(payload.get("days_since_last", 30) or 0) <= 1: flags.append("rapid_repeat_invoice")
    return {"ml_fraud_probability": probability,
            "risk": "high" if probability >= 0.65 or len(flags) >= 3 else "medium" if probability >= 0.35 or flags else "low",
            "rule_flags": flags}


class ReorderRequest(BaseModel):
    store: int = 1
    item: int = 1
    current_stock: float = 0
    lead_time_days: int = 7
    next_date: date | None = None
    recent_sales: list[float] = []


@app.post("/forecast/reorder")
def forecast_reorder(request: ReorderRequest) -> dict[str, Any]:
    if request.lead_time_days < 1 or request.lead_time_days > 90:
        raise HTTPException(422, "lead_time_days must be between 1 and 90")
    sales = [max(0.0, float(x)) for x in request.recent_sales if pd.notna(x)]
    if not sales:
        frame = pd.read_csv(DATA / "demand.csv", parse_dates=["date"])
        sales = frame.loc[(frame.store == request.store) & (frame.item == request.item), "sales"].tail(28).astype(float).tolist()
    avg = sum(sales) / len(sales) if sales else 0.0
    # Rolling mean is robust for the short recent-sales series supplied by the UI.
    daily = [round(avg, 2)] * request.lead_time_days
    safety = 1.65 * (pd.Series(sales).std(ddof=1) if len(sales) > 1 else 0) * (request.lead_time_days ** 0.5)
    point = max(0, round(avg * request.lead_time_days + safety))
    qty = max(0, point - round(request.current_stock))
    return {"daily_forecast": daily, "reorder_point": point, "suggested_order_qty": qty,
            "should_reorder": request.current_stock <= point, "average_daily_demand": round(avg, 2)}


@app.post("/rag/ask")
def ask_policy(payload: dict[str, Any]) -> dict[str, Any]:
    question = str(payload.get("question", "")).strip()
    if not question:
        raise HTTPException(422, "question is required")
    try:
        return rag_assistant.ask(question)
    except Exception as exc:
        return {"answer": "The policy assistant is unavailable. Check that the ML service, Chroma index, and local Ollama model are running.",
                "sources": [], "top_similarity": 0.0, "error": str(exc)}
