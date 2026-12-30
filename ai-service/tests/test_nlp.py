import pytest

from app.graph.comment_graph import analyze
from app.nlp import extract, similarity
from app.nlp.classify import aspects, sentiment
from app.nlp.text import detect_language, redact, stem_match


@pytest.mark.parametrize(("text", "code"), [
    ("The road is broken", "en"), ("রাস্তা খুব খারাপ", "bn"), ("এই policy টা very good", "mixed"),
    ("ei policy ta khub bhalo", "mixed"), ("123 !!!", "und"),
])
def test_language(text, code):
    assert detect_language(text)["code"] == code


@pytest.mark.parametrize(("text", "label"), [
    ("This is an excellent proposal", "positive"),
    ("This is not good", "negative"),
    ("The hospital is good but the fees are terrible", "mixed"),
    ("The meeting is on Monday", "neutral"),
    ("এই প্রস্তাব খুব ভালো", "positive"),
    ("এই প্রস্তাব ভালো না", "negative"),
    ("We need clean and safe buses", "neutral"),
    ("ভাড়া বাড়ানোর আগে বাসের মান উন্নত করা দরকার", "neutral"),
    ("I support this but the station must be safe", "positive"),
])
def test_sentiment(text, label):
    assert sentiment(text)["label"] == label


def test_short_bengali_stems_do_not_match_longer_words():
    assert stem_match("বাস", "বাস")
    assert not stem_match("বাসা", "বাস")
    assert not stem_match("মানুষের", "মান")


def test_each_aspect_gets_its_own_sentiment():
    found = {a["aspect"]: a["sentiment"] for a in aspects("The bus route is good but the fares are too expensive")}
    assert found["Transport"] == "positive"
    assert found["Cost & Affordability"] == "negative"


def test_personal_data_is_redacted():
    out = redact("Call me on 01712345678 or mail rahim@example.com")
    assert "01712345678" not in out and "rahim@example.com" not in out


def test_moderation_flags_but_leaves_normal_criticism_alone():
    assert extract.moderation("Buy cheap loans now!!! http://spam.example http://spam2.example click here")["is_flagged"]
    assert not extract.moderation("This policy is terrible and will hurt farmers")["is_flagged"]


def test_duplicates_and_clusters():
    rows = [{"id": 1, "text": "The bus fare is too expensive"}, {"id": 2, "text": "Parks need more trees"}]
    assert [d["id"] for d in similarity.duplicates("the bus fare is too expensive!", rows)] == [1]
    assert len(similarity.clusters([*rows, {"id": 3, "text": "Bus fare is too expensive"}])) == 2


def test_uncertain_comment_needs_a_person():
    result = analyze("The hospital is good but the fees are terrible")
    assert result["needs_review"] and result["review_reasons"]
    assert result["explanation"]["positive_terms"] and result["explanation"]["negative_terms"]


def test_duplicate_comment_is_flagged():
    result = analyze("The bus fare is too expensive", recent=[{"id": 9, "text": "The bus fare is too expensive"}])
    assert result["moderation"]["is_flagged"] and result["moderation"]["duplicates"][0]["id"] == 9
