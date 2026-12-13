import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

from database import init_db, upsert_sample_snack, list_scans, save_scan

SAMPLES_DIR = Path(__file__).resolve().parent / "static" / "samples"


def _load_font(size: int, bold: bool = False):
    candidates = (
        [
            "C:/Windows/Fonts/arialbd.ttf",
            "C:/Windows/Fonts/calibrib.ttf",
            "C:/Windows/Fonts/segoeuib.ttf",
        ]
        if bold
        else [
            "C:/Windows/Fonts/arial.ttf",
            "C:/Windows/Fonts/calibri.ttf",
            "C:/Windows/Fonts/segoeui.ttf",
        ]
    )
    for path in candidates:
        if Path(path).exists():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return ImageFont.load_default()


def _draw_label_card(
    out_path: Path,
    bg_color: tuple,
    accent_color: tuple,
    title: str,
    subtitle: str,
    lines: list[str],
    badge: str = "",
    is_back: bool = False,
) -> None:
    w, h = 640, 480
    img = Image.new("RGB", (w, h), bg_color)
    draw = ImageDraw.Draw(img)

    # Outer packaging border
    draw.rectangle([14, 14, w - 14, h - 14], outline=accent_color, width=5)

    # Top banner
    draw.rectangle([14, 14, w - 14, 100], fill=accent_color)
    font_title = _load_font(28, bold=True)
    font_sub = _load_font(17, bold=True)
    font_body = _load_font(16, bold=False)
    font_small = _load_font(14, bold=False)

    draw.text((34, 28), title, fill=(255, 255, 255), font=font_title)
    draw.text((34, 66), subtitle, fill=(235, 240, 245), font=font_sub)

    if badge:
        bx1, by1, bx2, by2 = w - 210, 114, w - 28, 152
        draw.rounded_rectangle([bx1, by1, bx2, by2], radius=8, fill=(220, 38, 38) if not is_back else (30, 41, 59))
        draw.text((bx1 + 12, by1 + 10), badge, fill=(255, 255, 255), font=font_small)

    y = 122 if not badge else 166
    text_color = (20, 25, 35)
    if is_back:
        # Nutrition box
        draw.rectangle([30, y, w - 30, h - 30], fill=(255, 255, 255), outline=(51, 65, 85), width=2)
        y += 14
        for idx, line in enumerate(lines):
            f = font_sub if idx == 0 or line.startswith("INGREDIENTS:") or line.startswith("Serving") else font_body
            draw.text((46, y), line, fill=text_color, font=f)
            y += 28 if idx == 0 else 25
    else:
        for idx, line in enumerate(lines):
            draw.rounded_rectangle([34, y, w - 34, y + 46], radius=10, fill=(255, 255, 255), outline=accent_color, width=2)
            draw.text((52, y + 12), line, fill=text_color, font=font_sub)
            y += 58

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(str(out_path), format="PNG")


SAMPLE_SNACKS = [
    {
        "slug": "digestive-biscuits",
        "product_name": "Digestive High-Fiber Biscuits",
        "front_bg": (254, 243, 199),
        "front_accent": (180, 83, 9),
        "front_subtitle": "FRONT OF PACK - 100g Family Pack",
        "front_badge": "NO ADDED TRANS FAT",
        "front_claims": [
            "CLAIM: High in Dietary Fiber & Whole Wheat",
            "CLAIM: Heart-Friendly Digestive Goodness",
            "CLAIM: Light 96 kcal per Serving!",
        ],
        "back_lines": [
            "NUTRITION FACTS (Per 20g Serving | 5 Servings / 100g Pack)",
            "Energy: 96 kcal   |  Total Fat: 4.2g (Sat Fat: 2.1g)",
            "Total Sugar: 3.4g |  Dietary Fiber: 1.0g  |  Sodium: 110mg",
            "----------------------------------------------------------",
            "INGREDIENTS: Refined Wheat Flour (Maida) 52%, Palm Oil 19%,",
            "Sugar 14%, Whole Wheat Flour 11%, Invert Sugar Syrup 3%,",
            "Liquid Glucose, Raising Agents (500ii, 503ii), Salt, Emulsifier.",
        ],
        "audit": {
            "product_name": "Digestive High-Fiber Biscuits",
            "bs_score": 78,
            "verdict_summary": "Marketed as a healthy whole-wheat snack, but refined flour (maida), palm oil, and added sugars make up over 60% of the packet.",
            "serving_trick": {
                "claimed_serving_g": 20,
                "total_packet_g": 100,
                "servings_per_packet": 5,
                "per_serving": {"calories": 96, "sugar_g": 3.4, "fat_g": 4.2, "sodium_mg": 110},
                "per_packet": {"calories": 480, "sugar_g": 17.0, "fat_g": 21.0, "sodium_mg": 550},
            },
            "claims_vs_reality": [
                {
                    "front_claim": "High in Dietary Fiber & Whole Wheat",
                    "reality": "Contains only 11% whole wheat and 5g fiber per 100g; #1 ingredient is refined wheat flour (52%).",
                    "status": "Misleading",
                },
                {
                    "front_claim": "Heart-Friendly Digestive Goodness",
                    "reality": "19% palm oil delivers 10.5g saturated fat per packet, which works against heart health.",
                    "status": "False",
                },
                {
                    "front_claim": "Light 96 kcal per Serving",
                    "reality": "Tiny 20g serving (about 2 biscuits) hides 480 kcal and 17g sugar in the 100g pack.",
                    "status": "Exaggerated",
                },
            ],
            "hidden_ingredients": [
                {
                    "name": "Invert Sugar Syrup",
                    "category": "Disguised Sugar",
                    "explanation": "A liquid sweetener listed separately from table sugar to push 'Sugar' lower on the ingredient list.",
                },
                {
                    "name": "Liquid Glucose",
                    "category": "Disguised Sugar",
                    "explanation": "Fast-spiking glucose syrup added for texture and sweetness alongside regular sugar.",
                },
                {
                    "name": "Refined Palm Oil (19%)",
                    "category": "Cheap Filler",
                    "explanation": "High in saturated palmitic acid; used as a cheap butter/olive-oil substitute.",
                },
            ],
        },
    },
    {
        "slug": "chocolate-malt-drink",
        "product_name": "ChocoBoost Kids Malt Drink",
        "front_bg": (237, 233, 254),
        "front_accent": (109, 40, 217),
        "front_subtitle": "FRONT OF PACK - 200g Refill Pouch",
        "front_badge": "NO CANE SUGAR*",
        "front_claims": [
            "CLAIM: Active Growth & Brain Power Formula",
            "CLAIM: No Refined Cane Sugar Added",
            "CLAIM: Rich Chocolate Malt Nutrition",
        ],
        "back_lines": [
            "NUTRITION FACTS (Per 20g Scoop | 10 Servings / 200g Pack)",
            "Energy: 80 kcal   |  Total Fat: 1.2g  |  Protein: 1.6g",
            "Total Sugar: 8.2g |  Carbs: 15.8g    |  Sodium: 45mg",
            "----------------------------------------------------------",
            "INGREDIENTS: Maltodextrin (38%), Malted Barley Extract (24%),",
            "Liquid Glucose (18%), Cocoa Powder (9%), Milk Solids,",
            "Palm Kernel Oil, Artificial Chocolate Flavour, Vitamins.",
        ],
        "audit": {
            "product_name": "ChocoBoost Kids Malt Drink",
            "bs_score": 86,
            "verdict_summary": "Uses a 'No Cane Sugar' loophole while packing over 55% maltodextrin and liquid glucose—spiking blood sugar faster than table sugar.",
            "serving_trick": {
                "claimed_serving_g": 20,
                "total_packet_g": 200,
                "servings_per_packet": 10,
                "per_serving": {"calories": 80, "sugar_g": 8.2, "fat_g": 1.2, "sodium_mg": 45},
                "per_packet": {"calories": 800, "sugar_g": 82.0, "fat_g": 12.0, "sodium_mg": 450},
            },
            "claims_vs_reality": [
                {
                    "front_claim": "No Refined Cane Sugar Added",
                    "reality": "Replaced cane sugar with Maltodextrin (38%) and Liquid Glucose (18%), which have a higher glycemic index than sucrose.",
                    "status": "Misleading",
                },
                {
                    "front_claim": "Active Growth & Brain Power Formula",
                    "reality": "Contains only 1.6g protein per serving; mostly fast-digesting starch and syrups.",
                    "status": "Exaggerated",
                },
                {
                    "front_claim": "Rich Chocolate Malt Nutrition",
                    "reality": "Cocoa is only 9%, boosted with artificial chocolate flavouring.",
                    "status": "Exaggerated",
                },
            ],
            "hidden_ingredients": [
                {
                    "name": "Maltodextrin (38%)",
                    "category": "Disguised Sugar",
                    "explanation": "A processed starch powder with a glycemic index (~105) higher than pure table sugar, legally excluded from 'added cane sugar'.",
                },
                {
                    "name": "Liquid Glucose (18%)",
                    "category": "Disguised Sugar",
                    "explanation": "Concentrated glucose syrup used to sweeten without listing sucrose.",
                },
                {
                    "name": "Palm Kernel Oil",
                    "category": "Ultra-Processed Additive",
                    "explanation": "Cheap saturated fat added for mouthfeel.",
                },
            ],
        },
    },
    {
        "slug": "protein-bar",
        "product_name": "ProFuel Crunch Protein Bar",
        "front_bg": (220, 252, 231),
        "front_accent": (21, 128, 61),
        "front_subtitle": "FRONT OF PACK - 60g Single Bar",
        "front_badge": "ZERO ADDED SUGAR",
        "front_claims": [
            "CLAIM: 20g Clean Muscle Protein*",
            "CLAIM: Zero Added Sugar - Keto Friendly",
            "CLAIM: Only 135 kcal per Serving",
        ],
        "back_lines": [
            "NUTRITION FACTS (Per 30g Half-Bar | 2 Servings / 60g Bar)",
            "Energy: 135 kcal  |  Protein: 6.5g  |  Total Fat: 5.5g",
            "Total Sugar: 1.5g |  Polyols: 9.0g  |  Sodium: 140mg",
            "----------------------------------------------------------",
            "INGREDIENTS: Soy Protein Isolate, Maltitol Syrup, Invert Syrup,",
            "Hydrogenated Palm Kernel Oil, Polydextrose, Cocoa Solids,",
            "Soy Lecithin, Sucralose (955), Artificial Vanilla Flavour.",
        ],
        "audit": {
            "product_name": "ProFuel Crunch Protein Bar",
            "bs_score": 68,
            "verdict_summary": "Splits a single 60g snack bar into two 30g servings to hide calories, delivers 13g protein instead of 20g, and relies on maltitol + invert syrup.",
            "serving_trick": {
                "claimed_serving_g": 30,
                "total_packet_g": 60,
                "servings_per_packet": 2,
                "per_serving": {"calories": 135, "sugar_g": 1.5, "fat_g": 5.5, "sodium_mg": 140},
                "per_packet": {"calories": 270, "sugar_g": 3.0, "fat_g": 11.0, "sodium_mg": 280},
            },
            "claims_vs_reality": [
                {
                    "front_claim": "20g Clean Muscle Protein*",
                    "reality": "Back label shows 6.5g per 30g serving = 13g total protein in the entire 60g bar (20g only if eaten with milk).",
                    "status": "False",
                },
                {
                    "front_claim": "Zero Added Sugar - Keto Friendly",
                    "reality": "Contains Invert Syrup and 18g of Maltitol Syrup per bar, which still raises blood glucose and can cause bloating.",
                    "status": "Misleading",
                },
                {
                    "front_claim": "Only 135 kcal per Serving",
                    "reality": "Nobody eats half a 60g bar—the full bar is 270 kcal.",
                    "status": "Exaggerated",
                },
            ],
            "hidden_ingredients": [
                {
                    "name": "Maltitol Syrup",
                    "category": "Disguised Sugar",
                    "explanation": "A sugar alcohol with ~75% the glycemic impact of sugar, often used to claim 'Zero Sugar'.",
                },
                {
                    "name": "Invert Syrup",
                    "category": "Disguised Sugar",
                    "explanation": "Liquid glucose-fructose syrup contradicting the 'Zero Added Sugar' front claim.",
                },
                {
                    "name": "Hydrogenated Palm Kernel Oil",
                    "category": "Ultra-Processed Additive",
                    "explanation": "Industrial fat used for chocolate-like coating.",
                },
            ],
        },
    },
    {
        "slug": "instant-noodles",
        "product_name": "Veggie Masala Instant Noodles",
        "front_bg": (254, 226, 226),
        "front_accent": (185, 28, 28),
        "front_subtitle": "FRONT OF PACK - 70g Single Pack",
        "front_badge": "MADE WITH REAL VEGGIES",
        "front_claims": [
            "CLAIM: Made with Real Garden Vegetables",
            "CLAIM: Goodness of Whole Spices & Iron",
            "CLAIM: Light 155 kcal Snack",
        ],
        "back_lines": [
            "NUTRITION FACTS (Per 35g Serving | 2 Servings / 70g Pack)",
            "Energy: 155 kcal  |  Total Fat: 6.8g  |  Sat Fat: 3.2g",
            "Total Sugar: 1.4g |  Sodium: 590mg   |  Fiber: 1.1g",
            "----------------------------------------------------------",
            "INGREDIENTS: Refined Wheat Flour (Maida) 68%, Palm Oil 17%,",
            "Salt, Dehydrated Vegetables (Carrot, Pea) 1.2%, Sugar,",
            "Flavour Enhancer (621, 627, 631), Hydrolysed Soy Protein.",
        ],
        "audit": {
            "product_name": "Veggie Masala Instant Noodles",
            "bs_score": 82,
            "verdict_summary": "A single 70g noodle block is split into two 35g servings to mask 1,180mg of sodium (half a day's limit) and 17% palm oil, with only 1.2% dried veggies.",
            "serving_trick": {
                "claimed_serving_g": 35,
                "total_packet_g": 70,
                "servings_per_packet": 2,
                "per_serving": {"calories": 155, "sugar_g": 1.4, "fat_g": 6.8, "sodium_mg": 590},
                "per_packet": {"calories": 310, "sugar_g": 2.8, "fat_g": 13.6, "sodium_mg": 1180},
            },
            "claims_vs_reality": [
                {
                    "front_claim": "Made with Real Garden Vegetables",
                    "reality": "Dehydrated vegetables make up just 1.2% of the packet (less than 1 gram).",
                    "status": "Misleading",
                },
                {
                    "front_claim": "Light 155 kcal Snack",
                    "reality": "A single 70g pack is almost always eaten in one sitting: 310 kcal and 1,180mg sodium.",
                    "status": "Exaggerated",
                },
            ],
            "hidden_ingredients": [
                {
                    "name": "Refined Wheat Flour (68%)",
                    "category": "Cheap Filler",
                    "explanation": "Stripped of bran and germ, providing fast carbs with minimal fiber.",
                },
                {
                    "name": "Flavour Enhancers (621, 627, 631)",
                    "category": "Ultra-Processed Additive",
                    "explanation": "MSG and disodium nucleotides used to mimic rich spice and vegetable umami.",
                },
                {
                    "name": "Palm Oil (17%)",
                    "category": "Cheap Filler",
                    "explanation": "Flash-frying oil contributing 6.4g saturated fat per pack.",
                },
            ],
        },
    },
    {
        "slug": "rolled-oats-classic",
        "product_name": "PureHarvest Classic Rolled Oats",
        "front_bg": (224, 242, 254),
        "front_accent": (3, 105, 161),
        "front_subtitle": "FRONT OF PACK - 200g Pouch",
        "front_badge": "100% WHOLEGRAIN",
        "front_claims": [
            "CLAIM: 100% Wholegrain Rolled Oats",
            "CLAIM: Zero Added Sugar or Preservatives",
            "CLAIM: Natural Source of Beta-Glucan Fiber",
        ],
        "back_lines": [
            "NUTRITION FACTS (Per 40g Serving | 5 Servings / 200g Pack)",
            "Energy: 150 kcal  |  Total Fat: 3.0g  |  Protein: 5.2g",
            "Total Sugar: 0.4g |  Dietary Fiber: 4.1g |  Sodium: 2mg",
            "----------------------------------------------------------",
            "INGREDIENTS: 100% Wholegrain Rolled Oats.",
            "No added sugar, no artificial flavours, no preservatives.",
            "Naturally rich in soluble beta-glucan fiber.",
        ],
        "audit": {
            "product_name": "PureHarvest Classic Rolled Oats",
            "bs_score": 12,
            "verdict_summary": "Honest, single-ingredient wholegrain food. Front-of-pack claims match the back nutrition table and ingredient list accurately.",
            "serving_trick": {
                "claimed_serving_g": 40,
                "total_packet_g": 200,
                "servings_per_packet": 5,
                "per_serving": {"calories": 150, "sugar_g": 0.4, "fat_g": 3.0, "sodium_mg": 2},
                "per_packet": {"calories": 750, "sugar_g": 2.0, "fat_g": 15.0, "sodium_mg": 10},
            },
            "claims_vs_reality": [
                {
                    "front_claim": "100% Wholegrain Rolled Oats",
                    "reality": "Ingredient list has only one item: 100% Wholegrain Rolled Oats.",
                    "status": "Verified",
                },
                {
                    "front_claim": "Zero Added Sugar or Preservatives",
                    "reality": "0.4g naturally occurring sugar per 40g serving and zero additives.",
                    "status": "Verified",
                },
                {
                    "front_claim": "Natural Source of Beta-Glucan Fiber",
                    "reality": "Delivers 4.1g dietary fiber per 40g serving (10.25g per 100g).",
                    "status": "Verified",
                },
            ],
            "hidden_ingredients": [],
        },
    },
]


def seed_all() -> None:
    init_db()
    for snack in SAMPLE_SNACKS:
        slug = snack["slug"]
        front_file = SAMPLES_DIR / f"{slug}_front.png"
        back_file = SAMPLES_DIR / f"{slug}_back.png"

        _draw_label_card(
            front_file,
            snack["front_bg"],
            snack["front_accent"],
            snack["product_name"],
            snack["front_subtitle"],
            snack["front_claims"],
            badge=snack["front_badge"],
            is_back=False,
        )
        _draw_label_card(
            back_file,
            (241, 245, 249),
            (51, 65, 85),
            snack["product_name"],
            "BACK OF PACK - Nutrition & Ingredients",
            snack["back_lines"],
            badge="INGREDIENTS",
            is_back=True,
        )

        upsert_sample_snack(
            slug=slug,
            product_name=snack["product_name"],
            front_img_path=f"/static/samples/{slug}_front.png",
            back_img_path=f"/static/samples/{slug}_back.png",
            cached_audit_json=json.dumps(snack["audit"]),
        )

    # Pre-seed 2 initial scans if scans table is empty so comparison works immediately
    if not list_scans(limit=1):
        for slug in ("digestive-biscuits", "rolled-oats-classic"):
            match = next(s for s in SAMPLE_SNACKS if s["slug"] == slug)
            audit = match["audit"]
            save_scan(
                product_name=audit["product_name"],
                bs_score=audit["bs_score"],
                serving_size_g=audit["serving_trick"]["claimed_serving_g"],
                packet_weight_g=audit["serving_trick"]["total_packet_g"],
                audit_json=json.dumps(audit),
            )


if __name__ == "__main__":
    seed_all()
    print("Seeded sample snacks and initial scans.")
