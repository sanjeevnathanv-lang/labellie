import re
import httpx
from fastapi import HTTPException

from gemini_service import normalize_serving_math
from models import AuditResponse, AuditResult, ClaimVsReality, HiddenIngredient, NutritionFacts, ServingTrick

DISGUISED_SUGARS = {
    "maltodextrin": "Processed starch powder with a higher glycemic index than table sugar.",
    "dextrose": "Pure glucose derived from corn, often used to mask total sugar.",
    "invert sugar": "Liquid glucose-fructose syrup added separately from table sugar.",
    "liquid glucose": "Concentrated glucose syrup used for sweetness and texture.",
    "high fructose corn syrup": "Industrial sweetener linked to rapid blood sugar spikes.",
    "glucose syrup": "Refined starch syrup that spikes blood glucose quickly.",
    "corn syrup": "Concentrated sugar syrup used as a cheap sweetener.",
    "maltitol": "Sugar alcohol with ~75% the glycemic impact of sugar.",
}

CHEAP_FILLERS = {
    "palm oil": "High in saturated palmitic acid; used as a cheap fat substitute.",
    "palm kernel oil": "Highly saturated industrial fat.",
    "refined wheat flour": "Stripped of bran and fiber, causing rapid carb absorption.",
    "maida": "Refined wheat flour stripped of fiber and micronutrients.",
}

ADDITIVES = {
    "monosodium glutamate": "Flavour enhancer (E621) used to mimic rich umami.",
    "e621": "MSG flavour enhancer.",
    "acesulfame": "Artificial zero-calorie sweetener.",
    "sucralose": "Artificial sweetener.",
    "aspartame": "Artificial sweetener.",
    "hydrogenated": "Chemically hardened industrial fat.",
}


def _parse_grams(text: str, default: float) -> float:
    if not text:
        return default
    m = re.search(r"(\d+(?:\.\d+)?)\s*(?:g|ml)\b", str(text), re.IGNORECASE)
    return float(m.group(1)) if m else default


def audit_barcode_openfoodfacts(barcode: str) -> AuditResponse:
    clean = re.sub(r"\D", "", barcode or "")
    if len(clean) < 8:
        raise HTTPException(status_code=400, detail="Please enter a valid 8–14 digit barcode.")

    url = f"https://world.openfoodfacts.org/api/v2/product/{clean}.json"
    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(url, headers={"User-Agent": "LabelLie/1.0 (Academic Project)"})
            resp.raise_for_status()
            payload = resp.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"OpenFoodFacts lookup failed: {exc}")

    if payload.get("status") != 1 or not payload.get("product"):
        raise HTTPException(status_code=404, detail=f"Product barcode '{clean}' not found in OpenFoodFacts.")

    p = payload["product"]
    name = p.get("product_name") or p.get("generic_name") or f"Product {clean}"
    nut = p.get("nutriments", {})

    total_g = _parse_grams(p.get("quantity"), 100.0)
    serving_g = _parse_grams(p.get("serving_size"), min(30.0, total_g))
    if serving_g <= 0:
        serving_g = 30.0

    kcal_100 = float(nut.get("energy-kcal_100g") or 0.0)
    sugar_100 = float(nut.get("sugars_100g") or 0.0)
    fat_100 = float(nut.get("fat_100g") or 0.0)
    sodium_100_g = float(nut.get("sodium_100g") or 0.0)
    sodium_100_mg = round(sodium_100_g * 1000.0, 1)

    factor = serving_g / 100.0
    per_serving = NutritionFacts(
        calories=round(kcal_100 * factor, 1),
        sugar_g=round(sugar_100 * factor, 1),
        fat_g=round(fat_100 * factor, 1),
        sodium_mg=round(sodium_100_mg * factor, 1),
    )

    ingredients_text = (p.get("ingredients_text_en") or p.get("ingredients_text") or "").lower()
    hidden: list[HiddenIngredient] = []
    for kw, exp in DISGUISED_SUGARS.items():
        if kw in ingredients_text:
            hidden.append(HiddenIngredient(name=kw.title(), category="Disguised Sugar", explanation=exp))
    for kw, exp in CHEAP_FILLERS.items():
        if kw in ingredients_text:
            hidden.append(HiddenIngredient(name=kw.title(), category="Cheap Filler", explanation=exp))
    for kw, exp in ADDITIVES.items():
        if kw in ingredients_text:
            hidden.append(HiddenIngredient(name=kw.title(), category="Ultra-Processed Additive", explanation=exp))

    # Compute transparent BS Score
    score = 15
    if sugar_100 > 20:
        score += 30
    elif sugar_100 > 10:
        score += 15
    if fat_100 > 20:
        score += 15
    if sodium_100_mg > 500:
        score += 15
    score += min(25, len(hidden) * 10)
    score = max(5, min(98, score))

    claims = [
        ClaimVsReality(
            front_claim=f"Listed Nutrition ({serving_g}g serving)",
            reality=f"Per 100g: {kcal_100:.0f} kcal, {sugar_100:.1f}g sugar, {fat_100:.1f}g fat, {sodium_100_mg:.0f}mg sodium.",
            status="Misleading" if sugar_100 > 15 or len(hidden) >= 2 else "Verified",
        )
    ]

    nova = p.get("nova_group")
    verdict = (
        f"Real-world OpenFoodFacts audit for {name}. "
        f"Contains {sugar_100:.1f}g sugar and {fat_100:.1f}g fat per 100g"
        + (f" (NOVA Group {nova} ultra-processed)." if nova == 4 else ".")
    )

    audit = AuditResult(
        product_name=name,
        bs_score=score,
        verdict_summary=verdict,
        serving_trick=ServingTrick(
            claimed_serving_g=serving_g,
            total_packet_g=total_g,
            servings_per_packet=round(total_g / serving_g, 2),
            per_serving=per_serving,
            per_packet=per_serving,
        ),
        claims_vs_reality=claims,
        hidden_ingredients=hidden,
    )
    audit = normalize_serving_math(audit)

    return AuditResponse(
        **audit.model_dump(),
        is_fallback=False,
        model_used="openfoodfacts-live-api",
    )
