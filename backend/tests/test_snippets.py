from moneta.snippets import highlight_full, make_snippet


def test_adjacent_matches_merge_into_one_mark():
    s = make_snippet("Companies buy back stock when they have spare cash.", {"compani", "buy", "back", "stock"}, 20)
    assert s.count("<mark>") == 1
    assert "<mark>Companies buy back stock</mark>" in s


def test_html_in_source_is_escaped():
    s = make_snippet("<script>alert(1)</script> dividend payout", {"dividend"}, 20)
    assert "<script>" not in s and "&lt;script&gt;" in s
    assert "<script>" not in highlight_full("<script>x</script> dividend", {"dividend"})


def test_window_contains_best_match_and_ellipsis():
    text = " ".join(["filler"] * 100 + ["dividend"] + ["filler"] * 100)
    s = make_snippet(text, {"dividend"}, 20)
    assert "<mark>dividend</mark>" in s and s.startswith("… ") and s.endswith(" …")
