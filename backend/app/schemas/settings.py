from typing import List, Optional
from pydantic import BaseModel

class SettingsResponse(BaseModel):
    priority_rules: str
    categories: List[str]


class SettingsUpdate(BaseModel):
    priority_rules: Optional[str] = None
    categories: Optional[List[str]] = None
