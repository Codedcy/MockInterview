"""Library CRUD service."""
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from models.library import LibraryItem
from errors import NotFoundError


class LibraryService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def list_items(self, category: str | None = None, search: str | None = None) -> list[LibraryItem]:
        q = select(LibraryItem)
        if category:
            q = q.where(LibraryItem.category == category)
        if search:
            q = q.where(
                (LibraryItem.title.contains(search))
                | (LibraryItem.tag.contains(search))
                | (LibraryItem.content.contains(search))
                | (LibraryItem.source.contains(search))
            )
        q = q.order_by(LibraryItem.category, LibraryItem.created_at.desc())
        result = await self.db.execute(q)
        return list(result.scalars().all())

    async def get_item(self, item_id: int) -> LibraryItem:
        item = await self.db.get(LibraryItem, item_id)
        if not item:
            raise NotFoundError("面经", item_id)
        return item

    async def update_item(self, item_id: int, content: str) -> LibraryItem:
        item = await self.get_item(item_id)
        item.content = content
        await self.db.commit()
        await self.db.refresh(item)
        return item

    async def create_items(self, items: list[dict]) -> list[LibraryItem]:
        objs = [LibraryItem(**d) for d in items]
        self.db.add_all(objs)
        await self.db.commit()
        return objs
