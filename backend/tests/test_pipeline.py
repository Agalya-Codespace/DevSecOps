"""
Tests for the AI security pipeline service.
"""
import pytest
import asyncio
from app.services.pipeline_service import (
    collect_artifact,
    run_security_scan,
    detect_threat,
    detect_anomaly,
    triage_vulnerability,
    compute_risk,
    enforce_zero_trust,
    incident_response,
    run_full_pipeline,
)


SAMPLE_ARTIFACT = {
    "lines_of_code": 1200,
    "dependencies": 15,
    "misconfigurations": 3,
    "known_vulnerabilities": 5,
    "privilege_issues": 1,
    "runtime_anomaly": 0,
}

HIGH_RISK_ARTIFACT = {
    "lines_of_code": 8000,
    "dependencies": 45,
    "misconfigurations": 9,
    "known_vulnerabilities": 14,
    "privilege_issues": 4,
    "runtime_anomaly": 1,
}


class TestModule1:
    def test_collect_artifact_normalizes(self):
        result = collect_artifact({"lines_of_code": "500", "dependencies": 10,
                                   "misconfigurations": 2, "known_vulnerabilities": 3,
                                   "privilege_issues": 1, "runtime_anomaly": 0})
        assert result["lines_of_code"] == 500
        assert isinstance(result["lines_of_code"], int)

    def test_collect_artifact_defaults(self):
        result = collect_artifact({})
        assert result["lines_of_code"] == 0
        assert result["runtime_anomaly"] == 0


class TestModule2:
    def test_scan_score_sum(self):
        artifact = {"known_vulnerabilities": 5, "misconfigurations": 3}
        assert run_security_scan(artifact) == 8

    def test_scan_score_zero(self):
        artifact = {"known_vulnerabilities": 0, "misconfigurations": 0}
        assert run_security_scan(artifact) == 0


class TestModule3:
    def test_detect_threat_returns_probability(self):
        artifact = collect_artifact(SAMPLE_ARTIFACT)
        scan_score = run_security_scan(artifact)
        prob, detected = detect_threat(artifact, scan_score)
        assert 0.0 <= prob <= 1.0
        assert isinstance(detected, bool)

    def test_high_risk_higher_probability(self):
        low_artifact = collect_artifact({"lines_of_code": 100, "dependencies": 5,
                                         "misconfigurations": 0, "known_vulnerabilities": 0,
                                         "privilege_issues": 0, "runtime_anomaly": 0})
        high_artifact = collect_artifact(HIGH_RISK_ARTIFACT)
        low_prob, _ = detect_threat(low_artifact, 0)
        high_prob, _ = detect_threat(high_artifact, 23)
        assert high_prob >= low_prob


class TestModule4:
    def test_anomaly_detected(self):
        assert detect_anomaly({"runtime_anomaly": 1}) == "Anomaly Detected"

    def test_normal(self):
        assert detect_anomaly({"runtime_anomaly": 0}) == "Normal"


class TestModule5:
    def test_critical_triage(self):
        summary, severity = triage_vulnerability({"known_vulnerabilities": 10})
        assert severity == "CRITICAL"

    def test_moderate_triage(self):
        summary, severity = triage_vulnerability({"known_vulnerabilities": 5})
        assert severity == "MODERATE"

    def test_low_triage(self):
        summary, severity = triage_vulnerability({"known_vulnerabilities": 1})
        assert severity == "LOW"


class TestModule6:
    def test_high_risk(self):
        artifact = {"privilege_issues": 4}
        score, level = compute_risk(artifact, scan_score=20)
        assert level == "HIGH"

    def test_medium_risk(self):
        artifact = {"privilege_issues": 1}
        score, level = compute_risk(artifact, scan_score=12)
        assert level == "MEDIUM"

    def test_low_risk(self):
        artifact = {"privilege_issues": 0}
        score, level = compute_risk(artifact, scan_score=5)
        assert level == "LOW"


class TestModule7:
    def test_access_denied_high(self):
        assert enforce_zero_trust("HIGH") == "Access Denied"

    def test_mfa_medium(self):
        assert enforce_zero_trust("MEDIUM") == "Additional Authentication Required"

    def test_access_granted_low(self):
        assert enforce_zero_trust("LOW") == "Access Granted"


class TestModule8:
    def test_pipeline_blocked_high(self):
        action, details = incident_response("HIGH", True)
        assert action == "Pipeline Blocked"
        assert details["rollback"] is True
        assert details["notify"] is True

    def test_review_medium(self):
        action, details = incident_response("MEDIUM", False)
        assert action == "Manual Security Review"

    def test_allowed_low(self):
        action, details = incident_response("LOW", False)
        assert action == "Deployment Allowed"
        assert details["rollback"] is False


class TestFullPipeline:
    def test_full_pipeline_runs(self):
        result = asyncio.run(run_full_pipeline(SAMPLE_ARTIFACT))
        required_keys = [
            "scan_score", "threat_probability", "threat_detected",
            "anomaly_status", "triage_summary", "triage_severity",
            "risk_score_value", "risk_level", "zero_trust_decision",
            "response_action", "response_details",
        ]
        for key in required_keys:
            assert key in result, f"Missing key: {key}"

    def test_high_risk_pipeline_blocked(self):
        result = asyncio.run(run_full_pipeline(HIGH_RISK_ARTIFACT))
        assert result["risk_level"] == "HIGH"
        assert result["zero_trust_decision"] == "Access Denied"
        assert result["response_action"] == "Pipeline Blocked"
