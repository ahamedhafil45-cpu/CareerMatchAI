"""
CareerMatch AI — Stage 7 Pydantic Request & Response Schemas
"""

from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field


class UserRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100, examples=["Ahamed Hafil"])
    email: str = Field(..., min_length=4, max_length=150, examples=["ahamedhafil@email.com"])
    password: str = Field(..., min_length=4, max_length=128, examples=["CareerMatch@2026"])
    target_role: str = Field(default="Data Scientist", examples=["Data Scientist"])


class UserLoginRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=150, examples=["ahamedhafil@email.com"])
    password: str = Field(..., min_length=4, max_length=128, examples=["CareerMatch@2026"])


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class JobRecommendationRequest(BaseModel):
    resume_text: Optional[str] = Field(default="", description="Optional raw resume text")
    skills: List[str] = Field(default_factory=list, examples=[["python", "sql", "machine learning", "pytorch", "aws"]])
    predicted_role: Optional[str] = Field(default="Data Scientist", examples=["Data Scientist"])
    predicted_domain: Optional[str] = Field(default="INFORMATION-TECHNOLOGY", examples=["INFORMATION-TECHNOLOGY"])
    years_experience: float = Field(default=2.0, ge=0.0, le=40.0)
    category_filter: Optional[str] = Field(default=None)
    top_k: int = Field(default=10, ge=1, le=50)


class JobMatchScoreRequest(BaseModel):
    resume_text: Optional[str] = Field(default="", description="Candidate resume text")
    candidate_skills: List[str] = Field(default_factory=list, examples=[["python", "sql", "machine learning", "tableau"]])
    years_experience: float = Field(default=2.0, ge=0.0, le=40.0)
    candidate_domain: Optional[str] = Field(default="INFORMATION-TECHNOLOGY")
    job_id: Optional[str] = Field(default=None, description="Job ID from indexed jobs corpus")
    job_title: Optional[str] = Field(default=None, examples=["Machine Learning Engineer"])
    job_description: Optional[str] = Field(default=None, description="Custom job description text if job_id is omitted")
    job_required_skills: List[str] = Field(default_factory=list)


class SkillGapRequest(BaseModel):
    candidate_skills: List[str] = Field(default_factory=list, examples=[["python", "sql", "pandas", "git"]])
    resume_text: Optional[str] = Field(default="", description="Optional resume text to extract skills from automatically")
    target_role: str = Field(default="Data Scientist", examples=["Data Scientist"])


class ResumeSuggestionsRequest(BaseModel):
    resume_text: str = Field(..., min_length=20, description="Full resume text to analyze")
    target_role: str = Field(default="Data Scientist", examples=["Data Scientist"])
    extracted_skills: Optional[List[str]] = Field(default=None)

