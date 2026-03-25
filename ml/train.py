#!/usr/bin/env python3
"""
Standalone ML model training script.
Run this to pre-train the threat detection model before starting the platform.

Usage:
    python ml/train.py [--samples 10000] [--output ml/models/threat_model.joblib]
"""
import argparse
import os
import sys

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score, classification_report, confusion_matrix, roc_auc_score
)
from sklearn.model_selection import train_test_split

try:
    from xgboost import XGBClassifier
    HAS_XGB = True
except ImportError:
    HAS_XGB = False


def generate_dataset(n_samples: int) -> pd.DataFrame:
    """Generate realistic synthetic DevSecOps artifact data."""
    np.random.seed(42)

    lines_of_code      = np.random.randint(100, 10000, n_samples)
    dependencies       = np.random.randint(5, 50, n_samples)
    misconfigurations  = np.random.randint(0, 10, n_samples)
    known_vulnerabilities = np.random.randint(0, 15, n_samples)
    privilege_issues   = np.random.randint(0, 5, n_samples)
    runtime_anomaly    = np.random.randint(0, 2, n_samples)
    scan_score         = known_vulnerabilities + misconfigurations

    # Realistic labeling: threats correlate with high CVEs, anomalies, and scan scores
    threat_score = (
        (known_vulnerabilities > 8).astype(int) * 3 +
        (scan_score > 18).astype(int) * 2 +
        (runtime_anomaly == 1).astype(int) * 2 +
        (privilege_issues > 3).astype(int) +
        (misconfigurations > 6).astype(int)
    )
    threat = (threat_score + np.random.randint(0, 3, n_samples) > 4).astype(int)

    return pd.DataFrame({
        "lines_of_code":        lines_of_code,
        "dependencies":         dependencies,
        "misconfigurations":    misconfigurations,
        "known_vulnerabilities": known_vulnerabilities,
        "privilege_issues":     privilege_issues,
        "runtime_anomaly":      runtime_anomaly,
        "scan_score":           scan_score,
        "threat":               threat,
    })


def train(n_samples: int = 10000, output_path: str = "ml/models/threat_model.joblib"):
    print(f"\n{'='*60}")
    print("  AI-DevSecOps — Threat Detection Model Training")
    print(f"{'='*60}\n")

    # Generate data
    print(f"Generating {n_samples:,} synthetic artifact samples…")
    df = generate_dataset(n_samples)
    print(f"  Threat rate: {df['threat'].mean()*100:.1f}%")

    X = df.drop("threat", axis=1)
    y = df["threat"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    results = {}

    # Random Forest
    print("\nTraining Random Forest…")
    rf = RandomForestClassifier(n_estimators=200, max_depth=15, min_samples_leaf=5, random_state=42, n_jobs=-1)
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)
    rf_proba = rf.predict_proba(X_test)[:, 1]
    results["Random Forest"] = {
        "model": rf,
        "accuracy": accuracy_score(y_test, rf_pred),
        "auc": roc_auc_score(y_test, rf_proba),
    }
    print(f"  Accuracy: {results['Random Forest']['accuracy']:.4f}")
    print(f"  AUC:      {results['Random Forest']['auc']:.4f}")

    # XGBoost
    if HAS_XGB:
        print("\nTraining XGBoost…")
        xgb = XGBClassifier(n_estimators=200, max_depth=6, learning_rate=0.1, random_state=42, eval_metric="logloss", verbosity=0)
        xgb.fit(X_train, y_train)
        xgb_pred = xgb.predict(X_test)
        xgb_proba = xgb.predict_proba(X_test)[:, 1]
        results["XGBoost"] = {
            "model": xgb,
            "accuracy": accuracy_score(y_test, xgb_pred),
            "auc": roc_auc_score(y_test, xgb_proba),
        }
        print(f"  Accuracy: {results['XGBoost']['accuracy']:.4f}")
        print(f"  AUC:      {results['XGBoost']['auc']:.4f}")

    # Pick best model
    best_name = max(results, key=lambda k: results[k]["auc"])
    best = results[best_name]
    print(f"\n✅ Best model: {best_name} (AUC={best['auc']:.4f})")

    # Classification report
    print("\nClassification Report:")
    if best_name == "XGBoost" and HAS_XGB:
        print(classification_report(y_test, xgb_pred, target_names=["Safe", "Threat"]))
    else:
        print(classification_report(y_test, rf_pred, target_names=["Safe", "Threat"]))

    # Feature importance
    print("Feature Importances:")
    importances = best["model"].feature_importances_
    for feat, imp in sorted(zip(X.columns, importances), key=lambda x: -x[1]):
        bar = "█" * int(imp * 40)
        print(f"  {feat:<28} {bar} {imp:.4f}")

    # Save
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    joblib.dump(best["model"], output_path)
    print(f"\n💾 Model saved to: {output_path}")
    print(f"{'='*60}\n")

    return best["model"]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train the DevSecOps threat detection model")
    parser.add_argument("--samples", type=int, default=10000, help="Number of training samples")
    parser.add_argument("--output", type=str, default="ml/models/threat_model.joblib", help="Output path for model")
    args = parser.parse_args()
    train(n_samples=args.samples, output_path=args.output)
