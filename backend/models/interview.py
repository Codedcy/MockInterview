from datetime import datetime
from sqlalchemy import String, Integer, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class Interview(Base):
    __tablename__ = "interviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    resume_id: Mapped[int] = mapped_column(Integer, ForeignKey("resumes.id"), nullable=False)
    company: Mapped[str] = mapped_column(String(100), nullable=False)
    level: Mapped[str] = mapped_column(String(50), default="")
    position: Mapped[str] = mapped_column(String(100), nullable=False)
    jd: Mapped[str | None] = mapped_column(Text, nullable=True)
    duration: Mapped[int | None] = mapped_column(Integer, nullable=True)   # 15/30/45/None(custom)
    question_min: Mapped[int] = mapped_column(Integer, default=7)
    question_max: Mapped[int] = mapped_column(Integer, default=9)
    status: Mapped[str] = mapped_column(String(20), default="in_progress")  # in_progress / completed
    total_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    report_generated: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
