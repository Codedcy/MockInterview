import { useState, useEffect } from 'react';
import AppShell from '../components/layout/AppShell';
import { Icon } from '../components/icons/Icons';
import { api, ApiError } from '../lib/api';
import type { LibraryItem } from '../lib/types';

export default function LibraryPage() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const load = () => {
    api.listLibrary(filter !== 'all' ? filter : undefined, search || undefined)
      .then(d => { setItems(d.items); setError(null); })
      .catch(e => setError(e instanceof ApiError ? e.userMessage : '加载失败'))
      .finally(() => setLoading(false));
  };
  useEffect(load, [filter, search]);

  const saveEdit = async (id: number) => {
    try {
      await api.updateLibraryItem(id, editText);
      setEditingId(null);
      load();
    } catch (e: any) { setError(e.userMessage || '保存失败'); }
  };

  const categories = [...new Set(items.map(i => i.category))];
  const allCats = ['all', ...categories];
  const grouped = Object.groupBy(items, i => i.category);

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">面经库</h1>
        <p className="text-base text-muted">系统根据面试过程自动整理的知识点和提升建议，支持搜索过滤和手动编辑。</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-3 py-3 px-4 border border-border rounded-pill bg-bg max-w-[500px] focus-within:border-accent focus-within:shadow-[0_0_0_4px_rgba(0,113,227,0.35)] transition-colors">
          <Icon name="icon-target" size={18} />
          <input className="flex-1 border-none outline-none font-body text-base bg-transparent text-fg placeholder:text-meta"
            placeholder="搜索知识点、标签或来源…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <span className="text-sm text-muted">{items.length} 条结果</span>
      </div>

      <div className="flex flex-wrap gap-2">
        {allCats.map(cat => (
          <button key={cat}
            className={`py-1 px-3 rounded-pill text-xs font-semibold border cursor-pointer transition-colors ${cat === filter ? 'bg-accent text-accent-on border-accent' : 'bg-surface text-fg-2 border-border-soft hover:border-meta'}`}
            onClick={() => setFilter(cat)}>
            {cat === 'all' ? '全部' : cat}
          </button>
        ))}
      </div>

      {loading ? <div className="text-muted text-center">加载中...</div> :
       items.length === 0 ? <div className="text-meta text-center py-8 text-sm">没有匹配的面经条目</div> : (
        <div className="flex flex-col gap-2">
          {Object.entries(grouped).map(([cat, catItems]) => catItems && (
            <div key={cat} className={`border border-border rounded-md bg-bg overflow-hidden ${collapsed.has(cat) ? 'collapsed' : ''}`}>
              <div className="flex items-center justify-between p-4 bg-surface cursor-pointer hover:bg-fg/3 transition-colors select-none"
                onClick={() => setCollapsed(prev => prev.has(cat) ? new Set([...prev].filter(c => c !== cat)) : new Set([...prev, cat]))}>
                <div className="flex items-center gap-3">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
                    style={{transform: collapsed.has(cat) ? 'rotate(-90deg)' : 'none', transition: 'transform 0.15s', color: 'var(--color-meta)'}}>
                    <polyline points="9 18 15 12 9 6"/></svg>
                  <h3 className="font-display text-base font-semibold">{cat}</h3>
                  <span className="font-mono text-xs text-meta bg-bg py-0.5 px-2 rounded-pill">{catItems.length}</span>
                </div>
              </div>
              {!collapsed.has(cat) && (
                <div className="flex flex-col border-t border-border-soft">
                  {catItems.map(item => (
                    <div key={item.id} className="grid grid-cols-[90px_1fr_auto] items-start gap-4 p-4 border-t border-border-soft first:border-t-0 hover:bg-surface-warm">
                      <span className="font-mono text-xs font-semibold text-accent uppercase tracking-[0.04em] pt-px">{item.tag}</span>
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-semibold text-sm">{item.title}</span>
                        {editingId === item.id ? (
                          <div className="col-span-full pt-3">
                            <textarea className="w-full border border-accent rounded-sm p-3 font-body text-sm text-fg outline-none resize-y shadow-[0_0_0_4px_rgba(0,113,227,0.35)]"
                              rows={5} value={editText} onChange={e => setEditText(e.target.value)} />
                            <div className="flex gap-2 mt-2">
                              <button className="text-xs font-semibold px-3 py-1 rounded-sm cursor-pointer border-none bg-accent text-accent-on hover:bg-accent-hover"
                                onClick={() => saveEdit(item.id)}>保存</button>
                              <button className="text-xs font-semibold px-3 py-1 rounded-sm cursor-pointer bg-surface text-fg-2 border border-border"
                                onClick={() => setEditingId(null)}>取消</button>
                            </div>
                          </div>
                        ) : expanded.has(item.id) ? (
                          <span className="text-sm text-fg-2 whitespace-pre-wrap pt-2" style={{lineHeight: 1.6}}>{item.content}</span>
                        ) : (
                          <span className="text-xs text-muted overflow-hidden" style={{maxHeight:'2.8em',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical'}}>
                            {item.content}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-xs text-meta whitespace-nowrap">{item.source}</span>
                        {editingId !== item.id && (
                          <>
                            <button className="text-xs text-meta hover:text-accent cursor-pointer border-none bg-none px-0 flex items-center gap-0.5"
                              onClick={() => { setEditingId(item.id); setEditText(item.content); }}>
                              <Icon name="icon-edit" size={12} /> 编辑
                            </button>
                            {!expanded.has(item.id) && (
                              <button className="text-xs text-accent cursor-pointer border-none bg-none"
                                onClick={() => setExpanded(prev => new Set([...prev, item.id]))}>展开详情</button>
                            )}
                            {expanded.has(item.id) && (
                              <button className="text-xs text-meta cursor-pointer border-none bg-none"
                                onClick={() => setExpanded(prev => { const next = new Set(prev); next.delete(item.id); return next; })}>收起详情</button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
