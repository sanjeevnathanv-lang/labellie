from typing import List, Optional, Literal
from pydantic import BaseModel, Field, field_validator


class NutritionFacts(BaseModel):
    calories: float = Field(..., ge=0, description="Calories in kcal")
    sugar_g: float = Field(..., ge=0, description="Sugar in grams")
    fat_g: float = Field(..., ge=0, description="Total fat in grams")
    sodium_mg: float = Field(0.0, ge=0, description="Sodium in milligrams")


class ServingTrick(BaseModel):
    claimed_serving_g: float = Field(..., ge=0, description="Claimed serving size in grams")
    total_packet_g: float = Field(..., ge=0, description="Total packet weight in grams")
    servings_per_packet: float = Field(..., ge=0, description="Number of servings per packet")
    per_serving: NutritionFacts
    per_packet: NutritionFacts


class ClaimVsReality(BaseModel):
    front_claim: str
    reality: str
    status: Literal["Verified", "Exaggerated", "Misleading", "False"] = "Misleading"

    @field_validator("status", mode="before")
    @classmethod
    def normalize_status(cls, v: str) -> str:
        if not isinstance(v, str):
            return "Misleading"
        low = v.strip().lower()
        if low in ("true", "verified", "accurate", "honest"):
            return "Verified"
        if low in ("exaggerated", "partial", "half-truth"):
            return "Exaggerated"
        if low in ("false", "lie", "deceptive"):
            return "False"
        return "Misleading"


class HiddenIngredient(BaseModel):
    name: str
    category: str
    explanation: str


class AuditResult(BaseModel):
    product_name: str
    bs_score: int = Field(..., ge=0, le=100)
    verdict_summary: str
    serving_trick: ServingTrick
    claims_vs_reality: List[ClaimVsReality] = Field(default_factory=list)
    hidden_ingredients: List[HiddenIngredient] = Field(default_factory=list)


class AuditResponse(AuditResult):
    scan_id: Optional[int] = None
    is_fallback: bool = False
    fallback_reason: Optional[str] = None
    model_used: Optional[str] = None
    created_at: Optional[str] = None


class ScanRecord(BaseModel):
    id: int
    product_name: str
    bs_score: int
    serving_size_g: float
    packet_weight_g: float
    audit: AuditResult
    created_at: str


class SampleSnackSummary(BaseModel):
    id: int
    slug: str
    product_name: str
    front_img_path: str
    back_img_path: str
    bs_score: int
    verdict_summary: str
