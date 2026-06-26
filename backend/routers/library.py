"""Library API routes."""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from database import get_db
from services.library_service import LibraryService
from schemas.library import LibraryItemResponse, LibraryListResponse, UpdateLibraryRequest

router = APIRouter(prefix="/api/v1/library")


@router.get("", response_model=LibraryListResponse)
async def list_library(
    category: str | None = Query(None),
    search: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    svc = LibraryService(db)
    items = await svc.list_items(category=category, search=search)
    return LibraryListResponse(items=items, total=len(items))


@router.patch("/{item_id}", response_model=LibraryItemResponse)
async def update_library_item(
    item_id: int, body: UpdateLibraryRequest, db: AsyncSession = Depends(get_db)
):
    svc = LibraryService(db)
    return await svc.update_item(item_id, body.content)
