"""Mazingira ya tests: database ya SQLite ndani ya memory, mpya kwa kila test."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db
from app.core.roles import Role
from app.core.security import PasswordHasher
from app.main import app
from app.models.user import User
from app.seeders.offering_type_seeder import OfferingTypeSeeder

ADMIN_PASSWORD = "Imara#2026x"


@pytest.fixture
def db_session() -> Session:
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = TestingSession()
    OfferingTypeSeeder(session).run()
    yield session
    session.close()
    engine.dispose()


@pytest.fixture
def client(db_session: Session) -> TestClient:
    app.dependency_overrides[get_db] = lambda: db_session
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def make_user(db_session: Session):
    def factory(username: str, password: str, role: Role, **fields) -> User:
        user = User(username=username, password_hash=PasswordHasher().hash(password), role=role.value, **fields)
        db_session.add(user)
        db_session.commit()
        return user

    return factory


class ApiClient:
    """Msaidizi wa tests: anaingia na kubeba token kwenye kila request."""

    def __init__(self, client: TestClient):
        self.client = client
        self.headers: dict[str, str] = {}

    def login(self, username: str, password: str) -> dict:
        response = self.client.post("/api/auth/login/", json={"username": username, "password": password})
        assert response.status_code == 200, response.text
        self.headers = {"Authorization": f"Bearer {response.json()['access']}"}
        return response.json()

    def get(self, url: str, **params):
        return self.client.get(url, params=params, headers=self.headers)

    def post(self, url: str, body: dict):
        return self.client.post(url, json=body, headers=self.headers)

    def patch(self, url: str, body: dict):
        return self.client.patch(url, json=body, headers=self.headers)

    def delete(self, url: str):
        return self.client.delete(url, headers=self.headers)


@pytest.fixture
def api(client: TestClient) -> ApiClient:
    return ApiClient(client)


@pytest.fixture
def admin_api(api: ApiClient, make_user) -> ApiClient:
    make_user("mkuu", ADMIN_PASSWORD, Role.SUPER_ADMIN, full_name="Msimamizi")
    api.login("mkuu", ADMIN_PASSWORD)
    return api


@pytest.fixture
def structure(admin_api: ApiClient) -> dict:
    """Jimbo 1 -> Mitaa 2 -> Kanisa 1 kwa kila mtaa."""
    jimbo = admin_api.post("/api/jimbo/", {"name": "Jimbo la Kati"}).json()
    mtaa_a = admin_api.post("/api/mitaa/", {"jimbo": jimbo["id"], "name": "Mtaa A"}).json()
    mtaa_b = admin_api.post("/api/mitaa/", {"jimbo": jimbo["id"], "name": "Mtaa B"}).json()
    church_1 = admin_api.post("/api/churches/", {"mtaa": mtaa_a["id"], "name": "Kanisa 1", "member_count": 120}).json()
    church_2 = admin_api.post("/api/churches/", {"mtaa": mtaa_b["id"], "name": "Kanisa 2", "member_count": 80}).json()
    return {"jimbo": jimbo, "mtaa_a": mtaa_a, "mtaa_b": mtaa_b, "church_1": church_1, "church_2": church_2}
