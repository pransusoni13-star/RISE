import os
from concurrent.futures import ThreadPoolExecutor
from collections import deque
from datetime import timedelta
from pathlib import Path

TEST_DB = Path(__file__).with_name(f"test-rise-{os.getpid()}.db")
os.environ["RISE_DATABASE_URL"] = os.environ.get("RISE_TEST_POSTGRES_URL", f"sqlite:///{TEST_DB.as_posix()}")
os.environ["RISE_JWT_SECRET"] = "test-secret-that-is-long-enough-for-tests-12345"

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.database import Base, SessionLocal, engine
from app.config import Settings
from app.main import app, settings, attempts, attempt_lock
import app.main as main_module
from app.models import FoundingInvite, ProgressEvent, RefreshSession, User, now_utc
from app.security import hash_token


def test_health_checks_database(monkeypatch) -> None:
    with TestClient(app) as client:
        healthy = client.get("/health")
        assert healthy.json() == {"status": "ok"}
        assert len(healthy.headers["X-Request-ID"]) == 36

        def unavailable():
            raise OperationalError("SELECT 1", {}, RuntimeError("database unavailable"))

        monkeypatch.setattr(engine, "connect", unavailable)
        response = client.get("/health")
        assert response.status_code == 503
        assert response.json() == {"detail": "Service temporarily unavailable"}


def test_registration_rejects_whitespace_display_names() -> None:
    with TestClient(app) as client:
        for name in ["   ", " a "]:
            response = client.post("/auth/register", json={"email": "blank@example.com", "password": "very-secure-password", "display_name": name})
            assert response.status_code == 422


def test_oversized_names_and_profile_collections_are_rejected() -> None:
    with TestClient(app) as client:
        oversized = {"email": "large-name@example.com", "password": "very-secure-password", "display_name": "A" * 1000}
        assert client.post("/auth/register", json=oversized).status_code == 422
        created = client.post("/auth/register", json={**oversized, "display_name": "Valid Member"}).json()
        headers = {"Authorization": f"Bearer {created['access_token']}"}
        for payload in [{"selected_goals": ["x"] * 1000}, {"selected_goals": ["x" * 101]}, {"focus_skills": ["x" * 101]}, {"focus_skills": ["a", "b", "c", "d"]}]:
            assert client.put("/profiles/me", json=payload, headers=headers).status_code == 422
        assert client.get("/profiles/me", headers=headers).json() is None


def test_password_reset_is_private_single_use_and_revokes_sessions(monkeypatch) -> None:
    delivered: dict[str, str] = {}

    def capture_reset(_settings, recipient: str, token: str) -> None:
        delivered.update(recipient=recipient, token=token)

    monkeypatch.setattr("app.main.send_password_reset", capture_reset)
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "reset@example.com", "password": "original-password", "display_name": "Reset Member"})
        assert created.status_code == 201
        old_access = created.json()["access_token"]
        generic = {"message": "If that address has an active RISE account, reset instructions will be sent."}
        assert client.post("/auth/password-reset/request", json={"email": "missing@example.com"}).json() == generic
        assert client.post("/auth/password-reset/request", json={"email": "RESET@example.com"}).json() == generic
        assert delivered["recipient"] == "reset@example.com"

        changed = client.post("/auth/password-reset/confirm", json={"token": delivered["token"], "new_password": "replacement-password"})
        assert changed.status_code == 204
        assert client.post("/auth/password-reset/confirm", json={"token": delivered["token"], "new_password": "another-password"}).status_code == 400
        assert client.post("/auth/login", json={"email": "reset@example.com", "password": "original-password"}).status_code == 401
        assert client.post("/auth/login", json={"email": "reset@example.com", "password": "replacement-password"}).status_code == 200
        assert client.get("/users/me", headers={"Authorization": f"Bearer {old_access}"}).status_code == 401
        old_refresh = created.json()["refresh_token"]
        assert client.post("/auth/refresh", json={"refresh_token": old_refresh}).status_code == 401


def test_email_verification_is_expiring_and_single_use(monkeypatch) -> None:
    delivered: dict[str, str] = {}

    def capture_verification(_settings, recipient: str, token: str) -> None:
        delivered.update(recipient=recipient, token=token)

    monkeypatch.setattr("app.main.send_email_verification", capture_verification)
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "verify@example.com", "password": "very-secure-password", "display_name": "Verify Member"})
        assert created.status_code == 201
        assert created.json()["verification_email_sent"] is True
        headers = {"Authorization": f"Bearer {created.json()['access_token']}"}
        assert delivered["recipient"] == "verify@example.com"
        assert client.get("/users/me/email-verification", headers=headers).json() == {"verified": False}
        assert client.post("/auth/email-verification/confirm", json={"token": delivered["token"]}).status_code == 204
        assert client.get("/users/me/email-verification", headers=headers).json() == {"verified": True}
        assert client.post("/auth/email-verification/confirm", json={"token": delivered["token"]}).status_code == 400


def test_email_delivery_failure_is_reported_without_losing_account(monkeypatch) -> None:
    def unavailable(*_args, **_kwargs) -> None:
        raise RuntimeError("mail provider unavailable")

    monkeypatch.setattr("app.main.send_email_verification", unavailable)
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "mail-failure@example.com", "password": "very-secure-password", "display_name": "Mail Failure"})
        assert created.status_code == 201
        assert created.json()["verification_email_sent"] is False
        headers = {"Authorization": f"Bearer {created.json()['access_token']}"}
        retry = client.post("/users/me/email-verification", headers=headers)
        assert retry.status_code == 503
        assert "could not send" in retry.json()["detail"]


def test_progress_is_isolated_between_accounts() -> None:
    with TestClient(app) as client:
        headers = []
        for email in ["first@example.com", "second@example.com"]:
            response = client.post("/auth/register", json={"email": email, "password": "very-secure-password", "display_name": "Test Member"})
            assert response.status_code == 201
            headers.append({"Authorization": f"Bearer {response.json()['access_token']}"})
        event = {"client_event_id": "mission:isolation", "event_type": "mission_completed", "skill_slug": "coding"}
        assert client.post("/progress/events", json=event).status_code == 401
        assert client.post("/progress/events", json=event, headers=headers[0]).status_code == 201
        assert client.get("/users/me/dashboard", headers=headers[0]).json()["total_missions"] == 1
        assert client.get("/users/me/dashboard", headers=headers[1]).json()["total_missions"] == 0
        assert client.get("/users/me/export", headers=headers[1]).json()["progress_events"] == []


def test_profiles_are_private_and_can_be_restored() -> None:
    with TestClient(app) as client:
        sessions = [client.post("/auth/register", json={"email": f"profile-{number}@example.com", "password": "very-secure-password", "display_name": f"Member {number}"}).json() for number in (1, 2)]
        headers = [{"Authorization": f"Bearer {session['access_token']}"} for session in sessions]
        assert client.get("/profiles/me", headers=headers[0]).json() is None
        plan = {"selected_goals": ["software-engineer", "fitness"], "custom_goal": "Build an app and run farther", "weekly_skill": "React Native", "focus_skills": ["React Native", "Running", "Communication"], "commitment": "Every 10 days", "available_time": "30 minutes", "experience": "beginner"}
        assert client.put("/profiles/me", json=plan, headers=headers[0]).status_code == 204
        assert client.get("/profiles/me", headers=headers[0]).json() == plan
        assert client.get("/profiles/me", headers=headers[1]).json() is None


def setup_function() -> None:
    with attempt_lock:
        attempts.clear()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        db.add(FoundingInvite(email="founder@example.com", code_hash=hash_token("FOUNDING-ONE")))
        db.commit()


def teardown_module() -> None:
    engine.dispose()
    TEST_DB.unlink(missing_ok=True)


def test_founding_registration_and_progress_are_idempotent(monkeypatch) -> None:
    monkeypatch.setattr(settings, "founding_redemption_enabled", True)
    with TestClient(app) as client:
        response = client.post("/auth/register", json={"email": "Founder@Example.com", "password": "very-secure-password", "display_name": "First Founder", "founding_code": "FOUNDING-ONE"})
        assert response.status_code == 201
        session = response.json()
        assert session["user"]["is_founding_member"] is True
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        event = {"client_event_id": "quiz:first", "event_type": "quiz_completed", "skill_slug": "react-native", "value": 60, "minutes": 20, "metadata": {}}
        assert client.post("/progress/events", json=event, headers=headers).json() == {"created": True}
        assert client.post("/progress/events", json=event, headers=headers).json() == {"created": False}
        event["client_event_id"] = "quiz:second"
        event["value"] = 90
        assert client.post("/progress/events", json=event, headers=headers).status_code == 201
        dashboard = client.get("/users/me/dashboard", headers=headers).json()
        assert dashboard["skills"][0]["improvement_points"] == 30
        assert client.get("/users/me/leaderboard", headers=headers).json()["opted_in"] is False
        leaderboard = client.put("/users/me/leaderboard", headers=headers).json()
        assert leaderboard["rank"] is None
        assert leaderboard["ranking_available"] is False
        assert leaderboard["period"] == "month"
        assert client.delete("/users/me/leaderboard", headers=headers).json()["opted_in"] is False
        export = client.get("/users/me/export", headers=headers)
        assert export.status_code == 200
        assert export.json()["account"]["email"] == "founder@example.com"
        assert export.json()["format_version"] == 2
        assert export.json()["founding_invites"] == [
            {
                "id": export.json()["founding_invites"][0]["id"],
                "email": "founder@example.com",
                "created_at": export.json()["founding_invites"][0]["created_at"],
                "claimed_at": export.json()["founding_invites"][0]["claimed_at"],
                "claimed_by_user_id": session["user"]["id"],
            }
        ]
        assert "code_hash" not in export.json()["founding_invites"][0]
        assert len(export.json()["progress_events"]) == 2
        assert client.delete("/users/me", headers=headers).status_code == 204
        assert client.get("/users/me", headers=headers).status_code == 401
        with SessionLocal() as db:
            assert db.query(FoundingInvite).filter(FoundingInvite.email == "founder@example.com").one_or_none() is None


def test_account_deletion_removes_an_unclaimed_email_bound_invite() -> None:
    with TestClient(app) as client:
        response = client.post("/auth/register", json={"email": "founder@example.com", "password": "very-secure-password", "display_name": "Unclaimed Founder"})
        assert response.status_code == 201
        headers = {"Authorization": f"Bearer {response.json()['access_token']}"}

        exported = client.get("/users/me/export", headers=headers).json()
        assert exported["founding_invites"][0]["email"] == "founder@example.com"
        assert exported["founding_invites"][0]["claimed_at"] is None
        assert exported["founding_invites"][0]["claimed_by_user_id"] is None
        assert "code_hash" not in exported["founding_invites"][0]

        assert client.delete("/users/me", headers=headers).status_code == 204
        with SessionLocal() as db:
            assert db.query(FoundingInvite).filter(FoundingInvite.email == "founder@example.com").one_or_none() is None


def test_leaderboard_counts_only_current_month_missions() -> None:
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "monthly@example.com", "password": "very-secure-password", "display_name": "Monthly Member"}).json()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        for client_event_id in ("mission:old", "mission:current"):
            assert client.post("/progress/events", json={"client_event_id": client_event_id, "event_type": "mission_completed", "skill_slug": "focus"}, headers=headers).status_code == 201
        with SessionLocal() as db:
            old_event = db.query(ProgressEvent).filter(ProgressEvent.client_event_id == "mission:old").one()
            old_event.created_at = now_utc() - timedelta(days=40)
            db.commit()
        leaderboard = client.put("/users/me/leaderboard", headers=headers).json()
        assert leaderboard["missions"] == 1
        assert leaderboard["period"] == "month"


def test_invite_cannot_be_claimed_by_another_email(monkeypatch) -> None:
    monkeypatch.setattr(settings, "founding_redemption_enabled", True)
    with TestClient(app) as client:
        response = client.post("/auth/register", json={"email": "other@example.com", "password": "very-secure-password", "display_name": "Other User", "founding_code": "FOUNDING-ONE"})
        assert response.status_code == 400


def test_login_attempts_are_rate_limited() -> None:
    with TestClient(app) as client:
        payload = {"email": "unknown@example.com", "password": "incorrect-password"}
        for _ in range(6):
            assert client.post("/auth/login", json=payload).status_code == 401
        assert client.post("/auth/login", json=payload).status_code == 429


def test_concurrent_refresh_consumes_a_token_only_once() -> None:
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "race-refresh@example.com", "password": "very-secure-password", "display_name": "Refresh Member"}).json()
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(lambda _: client.post("/auth/refresh", json={"refresh_token": session["refresh_token"]}).status_code, range(2)))
        assert sorted(responses) == [200, 401]


def test_concurrent_password_reset_consumes_a_link_only_once(monkeypatch) -> None:
    delivered = {}
    monkeypatch.setattr(main_module, "send_password_reset", lambda _settings, _recipient, token: delivered.update(token=token))
    with TestClient(app) as client:
        client.post("/auth/register", json={"email": "race-reset@example.com", "password": "very-secure-password", "display_name": "Reset Member"})
        client.post("/auth/password-reset/request", json={"email": "race-reset@example.com"})
        with ThreadPoolExecutor(max_workers=2) as pool:
            responses = list(pool.map(lambda _: client.post("/auth/password-reset/confirm", json={"token": delivered["token"], "new_password": "new-secure-password"}).status_code, range(2)))
        assert sorted(responses) == [204, 400]


def test_refresh_rotation_removes_revoked_session_rows() -> None:
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "rotation@example.com", "password": "very-secure-password", "display_name": "Rotation Member"}).json()
        refreshed = client.post("/auth/refresh", json={"refresh_token": created["refresh_token"]})
        assert refreshed.status_code == 200
        with SessionLocal() as db:
            sessions = list(db.query(RefreshSession).all())
            assert len(sessions) == 1
            assert sessions[0].revoked_at is None


def test_rate_limit_bucket_storage_prunes_stale_addresses(monkeypatch) -> None:
    monkeypatch.setattr(main_module, "RATE_LIMIT_MAX_BUCKETS", 3)
    monkeypatch.setattr(main_module, "last_rate_limit_cleanup", 0.0)
    stale_timestamp = main_module.monotonic() - main_module.RATE_LIMIT_MAX_WINDOW_SECONDS - 1
    with attempt_lock:
        attempts.update({f"login:stale-{index}": deque([stale_timestamp]) for index in range(3)})
    with TestClient(app) as client:
        response = client.post("/auth/login", json={"email": "unknown@example.com", "password": "incorrect-password"})
        assert response.status_code == 401
    with attempt_lock:
        assert list(attempts) == ["login:testclient"]


def test_founding_claims_wait_for_public_launch_and_analytics_are_private(monkeypatch) -> None:
    with TestClient(app) as client:
        public_config = client.get("/config/public").json()
        assert public_config["api_version"] == "1.2.0"
        assert public_config["release_commit"] == "local"
        assert public_config["founding_redemption_enabled"] is False
        assert public_config["email_delivery_ready"] is False
        blocked = client.post("/auth/register", json={"email": "founder@example.com", "password": "very-secure-password", "display_name": "First Founder", "founding_code": "FOUNDING-ONE"})
        assert blocked.status_code == 403
        response = client.post("/auth/register", json={"email": "founder@example.com", "password": "very-secure-password", "display_name": "First Founder", "signup_elapsed_seconds": 48, "usage_analytics_opt_in": True})
        assert response.status_code == 201
        headers = {"Authorization": f"Bearer {response.json()['access_token']}"}
        session_event = {"client_event_id": "session:first", "event_type": "app_session", "skill_slug": "app", "metadata": {"duration_seconds": 120}}
        assert client.post("/progress/events", json=session_event, headers=headers).status_code == 201
        assert client.post("/progress/events", json=session_event, headers=headers).json() == {"created": False}
        invite_event = {"client_event_id": "invite:first", "event_type": "invite_shared", "skill_slug": "app"}
        assert client.post("/progress/events", json=invite_event, headers=headers).status_code == 201
        assert client.post("/progress/events", json=invite_event, headers=headers).json() == {"created": False}
        assert client.get("/users/me/dashboard", headers=headers).json()["skills"] == []
        mission_started = {"client_event_id": "mission-started:day-1", "event_type": "mission_started", "skill_slug": "focus", "metadata": {"day": 1, "track": "life"}}
        assert client.post("/progress/events", json=mission_started, headers=headers).status_code == 201
        assert client.post("/progress/events", json=mission_started, headers=headers).json() == {"created": False}
        assert client.get("/users/me/dashboard", headers=headers).json()["skills"][0]["skill_slug"] == "focus"
        assert client.post("/users/me/founding-claim", json={"founding_code": "FOUNDING-ONE"}, headers=headers).status_code == 403
        assert client.get("/admin/analytics").status_code == 403
        monkeypatch.setattr(settings, "founding_redemption_enabled", True)
        assert client.post("/users/me/founding-claim", json={"founding_code": "FOUNDING-ONE"}, headers=headers).json()["is_founding_member"] is True
        monkeypatch.setattr(settings, "admin_api_key", "test-admin-key-long-enough-for-a-test-123")
        analytics = client.get("/admin/analytics", headers={"X-RISE-ADMIN-KEY": settings.admin_api_key}).json()
        assert analytics["total_members"] == 1
        assert analytics["analytics_participants"] == 1
        assert analytics["average_signup_seconds"] == 48
        assert analytics["total_app_minutes"] == 2.0
        assert analytics["invite_shares"] == 1
        assert analytics["members_who_shared"] == 1
        assert analytics["total_focused_minutes"] == 0
        assert analytics["members_with_mission_started"] == 1
        assert analytics["members_with_mission"] == 0
        assert analytics["mission_start_completion_rate_percent"] == 0.0
        assert analytics["average_minutes_to_first_mission_start"] is not None
        assert analytics["retention"]["day_1"]["eligible_members"] == 0
        assert analytics["feedback_email_pending"] == 0
        assert client.delete("/users/me/usage-analytics", headers=headers).json() == {"opted_in": False}
        assert client.get("/admin/analytics", headers={"X-RISE-ADMIN-KEY": settings.admin_api_key}).json()["analytics_participants"] == 0
        assert client.post("/progress/events", json={**session_event, "client_event_id": "session:second"}, headers=headers).status_code == 403
        assert client.post("/progress/events", json={**invite_event, "client_event_id": "invite:second"}, headers=headers).status_code == 403
        assert client.put("/users/me/usage-analytics", headers=headers).json() == {"opted_in": True}
        assert client.get("/admin/analytics", headers={"X-RISE-ADMIN-KEY": settings.admin_api_key}).json()["total_app_minutes"] == 0


def test_admin_analytics_reports_matured_retention_windows(monkeypatch) -> None:
    monkeypatch.setattr(settings, "admin_api_key", "test-admin-key-long-enough-for-a-test-123")
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "retention@example.com", "password": "very-secure-password", "display_name": "Retention Member", "usage_analytics_opt_in": True}).json()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        assert client.post("/progress/events", json={"client_event_id": "mission-started:retention", "event_type": "mission_started", "skill_slug": "focus"}, headers=headers).status_code == 201
        with SessionLocal() as db:
            user = db.query(User).filter(User.email == "retention@example.com").one()
            user.created_at = now_utc() - timedelta(days=40)
            event = db.query(ProgressEvent).filter(ProgressEvent.client_event_id == "mission-started:retention").one()
            event.created_at = user.created_at + timedelta(days=7, hours=12)
            db.commit()
        retention = client.get("/admin/analytics", headers={"X-RISE-ADMIN-KEY": settings.admin_api_key}).json()["retention"]
        assert retention["day_1"] == {"eligible_members": 1, "retained_members": 0, "rate_percent": 0.0}
        assert retention["day_7"] == {"eligible_members": 1, "retained_members": 1, "rate_percent": 100.0}
        assert retention["day_30"] == {"eligible_members": 1, "retained_members": 0, "rate_percent": 0.0}


def test_practice_retention_requires_real_practice_closed_windows_and_consent(monkeypatch) -> None:
    from app.models import ProductFeedback
    monkeypatch.setattr(settings, "admin_api_key", "test-admin-key-long-enough-for-a-test-123")
    admin = {"X-RISE-ADMIN-KEY": settings.admin_api_key}
    with TestClient(app) as client:
        empty = client.get("/admin/analytics", headers=admin).json()
        assert empty["practice_retention"]["day_7"]["return_rate_percent"] is None
        assert empty["mission_feedback"]["average_rating"] is None
        for index, consent in enumerate([True, False, True]):
            assert client.post("/auth/register", json={"email": f"practice-retention-{index}@example.com", "password": "very-secure-password", "display_name": "Practice Member", "usage_analytics_opt_in": consent}).status_code == 201
        first = now_utc() - timedelta(days=12)
        with SessionLocal() as db:
            users = [db.query(User).filter(User.email == f"practice-retention-{index}@example.com").one() for index in range(3)]
            for index, user in enumerate(users):
                anchor = first if index < 2 else now_utc() - timedelta(hours=2)
                user.created_at = anchor - timedelta(days=1)
                db.add(ProgressEvent(user_id=user.id, client_event_id=f"first:{index}", event_type="mission_completed", skill_slug="focus", value=0, minutes=0, event_metadata={}, created_at=anchor))
                if index < 2:
                    db.add(ProgressEvent(user_id=user.id, client_event_id=f"view:{index}", event_type="app_session", skill_slug="app", value=0, minutes=0, event_metadata={"duration_seconds": 60}, created_at=first + timedelta(days=7, hours=1)))
            db.add(ProductFeedback(user_id=users[0].id, category="mission", rating=4, message="A useful practice example.", app_version="test"))
            user_id = users[0].id
            db.commit()
        baseline = client.get("/admin/analytics", headers=admin).json()
        window = baseline["practice_retention"]["day_7"]
        assert window["eligible_members"] == 1
        assert window["returned_to_practice"] == 0
        assert window["completed_again"] == 0
        assert baseline["mission_feedback"] == {"responses": 1, "positive_ratings": 1, "average_rating": 4.0}
        with SessionLocal() as db:
            db.add(ProgressEvent(user_id=user_id, client_event_id="repeat:start", event_type="mission_started", skill_slug="focus", value=0, minutes=0, event_metadata={}, created_at=first + timedelta(days=7, hours=2)))
            db.commit()
        started = client.get("/admin/analytics", headers=admin).json()["practice_retention"]["day_7"]
        assert started["returned_to_practice"] == 1 and started["completed_again"] == 0
        with SessionLocal() as db:
            db.add(ProgressEvent(user_id=user_id, client_event_id="repeat:done", event_type="mission_completed", skill_slug="focus", value=0, minutes=0, event_metadata={}, created_at=first + timedelta(days=7, hours=3)))
            db.commit()
        completed = client.get("/admin/analytics", headers=admin).json()["practice_retention"]["day_7"]
        assert completed["repeat_completion_rate_percent"] == 100.0


def test_production_settings_require_private_database_and_https_origin() -> None:
    settings = Settings(env="production", jwt_secret="a-strong-production-secret-at-least-32", database_url="sqlite:///./local.db", allowed_origins="https://rise.example")
    try:
        settings.validate_for_startup()
        assert False, "production SQLite should be rejected"
    except RuntimeError as error:
        assert "PostgreSQL" in str(error)
    settings = Settings(env="production", jwt_secret="a-strong-production-secret-at-least-32", database_url="postgresql+psycopg://rise:password@db/rise", allowed_origins="https://rise.example", admin_api_key="test-admin-key-long-enough-for-a-test-123", public_app_url="https://rise.example", smtp_host="smtp.example", smtp_username="rise", smtp_password="private-test-password", email_from="RISE <support@rise.example>")
    settings.validate_for_startup()
    assert settings.cors_origins == ["https://rise.example"]


def test_production_settings_reject_resend_testing_sender() -> None:
    settings = Settings(env="production", jwt_secret="a-strong-production-secret-at-least-32", database_url="postgresql+psycopg://rise:password@db/rise", allowed_origins="https://rise.example", admin_api_key="test-admin-key-long-enough-for-a-test-123", public_app_url="https://rise.example", resend_api_key="re_test_key")
    try:
        settings.validate_for_startup()
        assert False, "the shared Resend testing sender should be rejected in production"
    except RuntimeError as error:
        assert "testing-only" in str(error)


def test_production_settings_validate_the_selected_provider_sender() -> None:
    common = {
        "env": "production",
        "jwt_secret": "a-strong-production-secret-at-least-32",
        "database_url": "postgresql+psycopg://rise:password@db/rise",
        "allowed_origins": "https://rise.example",
        "admin_api_key": "test-admin-key-long-enough-for-a-test-123",
        "public_app_url": "https://rise.example",
    }

    Settings(
        **common,
        email_provider="resend",
        resend_api_key="re_test_key",
        resend_from_email="RISE <hello@rise.example>",
    ).validate_for_startup()

    try:
        Settings(
            **common,
            email_provider="resend",
            resend_api_key="re_test_key",
            email_from="RISE <hello@rise.example>",
            resend_from_email="RISE <onboarding@resend.dev>",
        ).validate_for_startup()
        assert False, "the selected Resend sender should be validated instead of the fallback sender"
    except RuntimeError as error:
        assert "testing-only" in str(error)

    try:
        Settings(
            **common,
            email_provider="smtp",
            smtp_host="smtp.example",
            smtp_username="rise",
            smtp_password="private-test-password",
        ).validate_for_startup()
        assert False, "SMTP should not send from the shared Resend testing identity"
    except RuntimeError as error:
        assert "testing-only" in str(error)


def test_email_delivery_readiness_rejects_shared_sender_and_accepts_authenticated_sender() -> None:
    assert Settings(resend_api_key="re_test_key").email_delivery_ready is False
    assert Settings(resend_api_key="re_test_key", resend_from_email="RISE <hello@rise.example>").email_delivery_ready is True
    assert Settings(email_provider="smtp", smtp_host="smtp.example", smtp_username="rise", smtp_password="private-test-password").email_delivery_ready is False
    assert Settings(email_provider="smtp", smtp_host="smtp.example", smtp_username="rise", smtp_password="private-test-password", email_from="RISE <hello@rise.example>").email_delivery_ready is True


def test_production_settings_require_the_selected_email_provider() -> None:
    common = {
        "env": "production",
        "jwt_secret": "a-strong-production-secret-at-least-32",
        "database_url": "postgresql+psycopg://rise:password@db/rise",
        "allowed_origins": "https://rise.example",
        "admin_api_key": "test-admin-key-long-enough-for-a-test-123",
        "public_app_url": "https://rise.example",
        "email_from": "RISE <rise.app13@gmail.com>",
    }
    try:
        Settings(**common, email_provider="smtp").validate_for_startup()
        assert False, "selected SMTP should require complete SMTP settings"
    except RuntimeError as error:
        assert "complete SMTP" in str(error)

    Settings(
        **common,
        email_provider="smtp",
        resend_api_key="re_present_but_disabled",
        smtp_host="smtp.gmail.com",
        smtp_username="rise.app13@gmail.com",
        smtp_password="private-test-password",
    ).validate_for_startup()


def test_usage_analytics_requires_opt_in_and_metadata_is_bounded() -> None:
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "private@example.com", "password": "very-secure-password", "display_name": "Private User", "signup_elapsed_seconds": 20}).json()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        assert client.get("/users/me/usage-analytics", headers=headers).json() == {"opted_in": False}
        event = {"client_event_id": "session:private", "event_type": "app_session", "skill_slug": "app", "metadata": {"duration_seconds": 60}}
        assert client.post("/progress/events", json=event, headers=headers).status_code == 403
        assert client.post("/progress/events", json={**event, "event_type": "mission_completed", "metadata": {"note": "x" * 3000}}, headers=headers).status_code == 422
        assert client.put("/users/me/usage-analytics", headers=headers).json() == {"opted_in": True}
        assert client.post("/progress/events", json=event, headers=headers).status_code == 201
        assert client.delete("/users/me/usage-analytics", headers=headers).json() == {"opted_in": False}
        assert all(item["event_type"] != "app_session" for item in client.get("/users/me/export", headers=headers).json()["progress_events"])


def test_feedback_is_authenticated_emailed_exported_and_deleted(monkeypatch) -> None:
    delivered: dict[str, object] = {}

    def capture_feedback(_settings, recipient: str, **details) -> None:
        delivered.update(recipient=recipient, **details)

    monkeypatch.setattr("app.main.send_product_feedback_notification", capture_feedback)
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "feedback@example.com", "password": "very-secure-password", "display_name": "Feedback Member"}).json()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        payload = {"client_feedback_id": "feedback-accessibility-001", "category": "accessibility", "rating": 4, "message": "The larger text setting needs more room on the mission screen.", "app_version": "1.0.0"}
        assert client.post("/feedback", json=payload).status_code == 401
        assert client.post("/feedback", json={**payload, "rating": 9}, headers=headers).status_code == 422
        assert client.post("/feedback", json=payload, headers=headers).json() == {"received": True, "email_notified": True}
        assert client.post("/feedback", json=payload, headers=headers).json() == {"received": True, "email_notified": True}
        assert delivered["recipient"] == "rise.app13@gmail.com"
        assert delivered["member_email"] == "feedback@example.com"
        assert delivered["message"] == payload["message"]
        exported = client.get("/users/me/export", headers=headers).json()
        assert exported["product_feedback"][0]["category"] == "accessibility"
        assert len(exported["product_feedback"]) == 1
        assert client.delete("/users/me", headers=headers).status_code == 204


def test_feedback_remains_saved_when_support_email_fails(monkeypatch) -> None:
    def unavailable(*_args, **_kwargs) -> None:
        raise RuntimeError("mail provider unavailable")

    monkeypatch.setattr("app.main.send_product_feedback_notification", unavailable)
    with TestClient(app) as client:
        session = client.post("/auth/register", json={"email": "feedback-fallback@example.com", "password": "very-secure-password", "display_name": "Feedback Fallback"}).json()
        headers = {"Authorization": f"Bearer {session['access_token']}"}
        payload = {"client_feedback_id": "feedback-fallback-001", "category": "bug", "rating": 2, "message": "The mission button did not respond on my first tap.", "app_version": "1.0.0"}
        assert client.post("/feedback", json=payload, headers=headers).json() == {"received": True, "email_notified": False}
        delivered: list[str] = []
        monkeypatch.setattr("app.main.send_product_feedback_notification", lambda *_args, **_kwargs: delivered.append("sent"))
        assert client.post("/feedback", json=payload, headers=headers).json() == {"received": True, "email_notified": True}
        assert delivered == ["sent"]
        exported = client.get("/users/me/export", headers=headers).json()
        assert exported["product_feedback"][0]["message"] == payload["message"]
        assert len(exported["product_feedback"]) == 1



def test_logout_revokes_access_even_after_refresh_rotates() -> None:
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "logout-race@example.com", "password": "very-secure-password", "display_name": "Logout Member"}).json()
        refreshed = client.post("/auth/refresh", json={"refresh_token": created["refresh_token"]}).json()
        old_headers = {"Authorization": f"Bearer {created['access_token']}"}
        assert client.post("/auth/logout", json={"refresh_token": created["refresh_token"]}, headers=old_headers).status_code == 204
        assert client.get("/users/me", headers={"Authorization": f"Bearer {refreshed['access_token']}"}).status_code == 401
        assert client.post("/auth/refresh", json={"refresh_token": refreshed["refresh_token"]}).status_code == 401


def test_access_claims_are_required_and_absolute_refresh_expiry_is_retained() -> None:
    import jwt
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "claims@example.com", "password": "very-secure-password", "display_name": "Claims Member"}).json()
        claims = jwt.decode(created["access_token"], settings.jwt_secret, algorithms=["HS256"], audience="rise-client", issuer="rise-api")
        for missing in ("exp", "iat", "sid", "auth_time", "iss", "aud"):
            bad = {key: value for key, value in claims.items() if key != missing}
            token = jwt.encode(bad, settings.jwt_secret, algorithm="HS256")
            assert client.get("/users/me", headers={"Authorization": f"Bearer {token}"}).status_code == 401
        with SessionLocal() as db:
            before = db.query(RefreshSession).one().expires_at
        result = client.post("/auth/refresh", json={"refresh_token": created["refresh_token"]})
        assert result.status_code == 200
        with SessionLocal() as db:
            assert db.query(RefreshSession).one().expires_at == before


def _fixed_budget_clock(monkeypatch, instant):
    from datetime import datetime
    from types import SimpleNamespace
    import app.budgets as budget_module
    clock = [instant]
    monkeypatch.setattr(budget_module, "datetime", SimpleNamespace(now=lambda _tz: clock[0], fromtimestamp=datetime.fromtimestamp))
    return clock


def test_shared_auth_limit_survives_process_limiter_reset(monkeypatch) -> None:
    from datetime import datetime, timezone
    # Keep every attempt in one quota window, even when CI crosses a real minute.
    _fixed_budget_clock(monkeypatch, datetime(2026, 11, 28, 12, 0, 15, tzinfo=timezone.utc))
    with TestClient(app) as client:
        for _ in range(6):
            assert client.post("/auth/login", json={"email": "limited@example.com", "password": "incorrect-password"}).status_code == 401
        with attempt_lock:
            attempts.clear()
        result = client.post("/auth/login", json={"email": "limited@example.com", "password": "incorrect-password"})
        assert result.status_code == 429
        assert int(result.headers["Retry-After"]) > 0


def test_shared_budget_reopens_only_at_its_fixed_window_boundary(monkeypatch) -> None:
    from datetime import datetime, timezone, timedelta
    import pytest
    from fastapi import HTTPException
    from app.budgets import enforce_budgets
    clock = _fixed_budget_clock(monkeypatch, datetime(2026, 11, 28, 12, 0, 55, tzinfo=timezone.utc))
    with SessionLocal() as db:
        enforce_budgets(db, [("boundary-budget", 1, 60, 1)])
        with pytest.raises(HTTPException) as rejected:
            enforce_budgets(db, [("boundary-budget", 1, 60, 1)])
        assert rejected.value.status_code == 429
        assert rejected.value.headers["Retry-After"] == "5"
        clock[0] += timedelta(seconds=4)
        with pytest.raises(HTTPException):
            enforce_budgets(db, [("boundary-budget", 1, 60, 1)])
        clock[0] += timedelta(seconds=1)
        enforce_budgets(db, [("boundary-budget", 1, 60, 1)])


def test_cumulative_minutes_are_bounded_and_duplicate_retry_is_free() -> None:
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "minutes@example.com", "password": "very-secure-password", "display_name": "Minutes Member"}).json()
        headers = {"Authorization": f"Bearer {created['access_token']}"}
        event = {"client_event_id": "minute:one", "event_type": "mission_completed", "skill_slug": "focus", "minutes": 1440}
        assert client.post("/progress/events", json=event, headers=headers).status_code == 201
        assert client.post("/progress/events", json=event, headers=headers).json() == {"created": False}
        result = client.post("/progress/events", json={**event, "client_event_id": "minute:two", "minutes": 1}, headers=headers)
        assert result.status_code == 429
        assert client.get("/users/me/dashboard", headers=headers).json()["total_minutes"] == 1440
        snapshot = client.get("/users/me/leaderboard", headers=headers).json()
        assert snapshot["rank"] is None and snapshot["ranking_available"] is False


def test_active_session_count_is_bounded() -> None:
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "sessions@example.com", "password": "very-secure-password", "display_name": "Session Member"}).json()
        for _ in range(12):
            with SessionLocal() as db:
                main_module.issue_session(db, db.get(User, created["user"]["id"]))
        with SessionLocal() as db:
            assert db.query(RefreshSession).count() == 10
        assert client.get("/users/me", headers={"Authorization": f"Bearer {created['access_token']}"}).status_code == 401


def test_recent_login_is_required_for_export_after_refresh() -> None:
    with TestClient(app) as client:
        created = client.post("/auth/register", json={"email": "recent@example.com", "password": "very-secure-password", "display_name": "Recent Member"}).json()
        with SessionLocal() as db:
            db.query(RefreshSession).one().created_at = now_utc() - timedelta(minutes=20)
            db.commit()
        refreshed = client.post("/auth/refresh", json={"refresh_token": created["refresh_token"]}).json()
        headers = {"Authorization": f"Bearer {refreshed['access_token']}"}
        assert client.get("/users/me", headers=headers).status_code == 200
        assert client.get("/users/me/export", headers=headers).status_code == 428
        assert client.delete("/users/me", headers=headers).status_code == 428



def test_large_export_is_paged_without_cross_account_records() -> None:
    with TestClient(app) as client:
        a = client.post("/auth/register", json={"email": "archive-a@example.com", "password": "very-secure-password", "display_name": "Archive A"}).json()
        b = client.post("/auth/register", json={"email": "archive-b@example.com", "password": "very-secure-password", "display_name": "Archive B"}).json()
        with SessionLocal() as db:
            db.add_all(ProgressEvent(user_id=a["user"]["id"], client_event_id=f"archive:{i}", event_type="mission_started", skill_slug="focus") for i in range(501))
            db.commit()
        ah = {"Authorization": f"Bearer {a['access_token']}"}
        bh = {"Authorization": f"Bearer {b['access_token']}"}
        assert client.get("/users/me/export", headers=ah).status_code == 413
        first = client.get("/users/me/export?page=0", headers=ah).json()
        second = client.get("/users/me/export?page=1", headers=ah).json()
        assert len(first["progress_events"]) == 500 and first["pagination"]["more"] is True
        assert len(second["progress_events"]) == 1 and second["pagination"]["more"] is False
        assert len({e["client_event_id"] for e in first["progress_events"] + second["progress_events"]}) == 501
        assert client.get("/users/me/export?page=0", headers=bh).json()["progress_events"] == []


def test_shared_quota_is_atomic_across_database_sessions() -> None:
    from app.budgets import enforce_budgets
    from fastapi import HTTPException
    def reserve(_):
        with SessionLocal() as db:
            try:
                enforce_budgets(db, [("atomic-audit-budget", 1, 3600, 1)])
                return 200
            except HTTPException as exc:
                return exc.status_code
    with ThreadPoolExecutor(max_workers=2) as pool:
        assert sorted(pool.map(reserve, range(2))) == [200, 429]
