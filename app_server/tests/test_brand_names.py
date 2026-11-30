from services.brand_names import brand_key, matching_offer_brand_names


def test_brand_key_ignores_case_and_punctuation():
    assert brand_key("SAPPHIRE") == brand_key("Sapphire")
    assert brand_key("SKECHERS") == brand_key("Skechers")
    assert brand_key("Levi's") == brand_key("Levi’s")


def test_brand_key_strips_regional_suffix():
    assert brand_key("Hush Puppies") == brand_key("Hush Puppies Pakistan")
    assert brand_key("Bata") == brand_key("Bata PK")


def test_brand_key_keeps_distinct_brands_apart():
    assert brand_key("Nishat") != brand_key("Nishat Linen")
    assert brand_key("Demo") != brand_key("Supademo")


def test_brand_key_empty():
    assert brand_key(None) == ""
    assert brand_key("  ") == ""


def test_matching_offer_brand_names_maps_raw_offer_names(mock_session):
    mock_session.query.return_value.filter.return_value.distinct.return_value = [
        ("SAPPHIRE",), ("Sapphire",), ("Hush Puppies",), ("Levi's",), ("Nishat",),
    ]
    result = matching_offer_brand_names(mock_session, {"Sapphire", "Hush Puppies Pakistan"})
    assert result == {"SAPPHIRE", "Sapphire", "Hush Puppies"}


def test_matching_offer_brand_names_empty_input_skips_query(mock_session):
    assert matching_offer_brand_names(mock_session, set()) == set()
    mock_session.query.assert_not_called()
