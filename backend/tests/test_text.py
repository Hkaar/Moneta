from moneta.text import doc_tokens, tokenize, tokenize_spans


def test_tokenize_keeps_compound_terms_and_drops_stopwords():
    assert tokenize("What is a P/E ratio in 10-K filings?") == ["p/e", "ratio", "10-k", "file"]
    assert tokenize("why do companies buy back their stock") == ["compani", "buy", "back", "stock"]


def test_spans_match_tokens_and_offsets():
    text = "Companies' Buy-back of the S&P 500 stock"
    spans = tokenize_spans(text)
    assert tokenize(text) == [s for s, _, _ in spans]
    for stem, a, b in spans:
        assert text[a:b].lower().startswith(stem[:2]) or not stem.isalpha()


def test_tenk_doc_tokens_add_company_and_ticker():
    toks = doc_tokens("tenk", {"text": "x", "company": "Apple Inc.", "ticker": "AAPL"})
    assert toks[-2:] == ["appl", "aapl"]
    assert "inc" not in toks
