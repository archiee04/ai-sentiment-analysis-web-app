from app.services import sentiment_service

VALID = {"name": "Asha", "email": "asha@example.com", "message": "I love it!"}


def test_valid_feedback_is_saved_and_analysed(client):
    response = client.post("/api/feedback", json=VALID)
    assert response.status_code == 201
    body = response.json()
    assert body["analysis_status"] == "pending"
    assert response.headers["location"] == f"/api/feedback/{body['id']}"

    # TestClient runs background tasks before returning, so analysis is done.
    record = client.get(f"/api/feedback/{body['id']}").json()
    assert record["analysis_status"] == "completed"
    assert record["analysis"]["sentiment"] == "Positive"


def test_invalid_email_is_rejected(client):
    response = client.post("/api/feedback", json={**VALID, "email": "not-an-email"})
    assert response.status_code == 422
    assert response.json()["errors"][0]["field"] == "email"


def test_empty_message_is_rejected(client):
    response = client.post("/api/feedback", json={**VALID, "message": "   "})
    assert response.status_code == 422
    assert response.json()["errors"][0]["field"] == "message"


def test_feedback_retrieval(client):
    created = client.post("/api/feedback", json=VALID).json()
    listing = client.get("/api/feedback?limit=100").json()
    assert any(item["id"] == created["id"] for item in listing["items"])
    assert listing["total"] >= 1
    assert client.get("/api/feedback/999999").status_code == 404


def test_ai_outage_does_not_lose_feedback(client, fake_llm):
    fake_llm.error = sentiment_service.AnalysisUnavailableError("down")
    response = client.post("/api/feedback", json=VALID)
    assert response.status_code == 201  # still saved
    record = client.get(f"/api/feedback/{response.json()['id']}").json()
    assert record["analysis_status"] == "failed"

    # Retry once the provider is back.
    fake_llm.error = None
    retried = client.post(f"/api/feedback/{record['id']}/analyze").json()
    assert retried["analysis_status"] == "completed"
