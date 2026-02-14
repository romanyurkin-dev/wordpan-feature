from pydantic import BaseModel, Field
from typing import List


class WordDifficulty(BaseModel):
    """Schema for a single word's difficulty classification."""

    word: str = Field(
        ...,
        description="The word being classified"
    )
    difficulty: str = Field(
        ...,
        description="One of: beginner, intermediate, advanced"
    )
    reason: str = Field(
        ...,
        description="Brief explanation of the classification"
    )


class DifficultyOutput(BaseModel):
    """Schema for the difficulty classification output."""

    classifications: List[WordDifficulty] = Field(
        ...,
        description="List of word difficulty classifications"
    )
