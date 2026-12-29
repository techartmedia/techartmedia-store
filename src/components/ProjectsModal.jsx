import React, { useMemo, useState } from 'react';
import { X, Cpu, Eye, ArrowLeft, Search } from 'lucide-react';
import { incrementProjectHits } from '../storeApi';

export default function ProjectsModal({ open, onClose, projects = [] }) {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [activeProject, setActiveProject] = useState(null);

  const visibleProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (p.is_active === false) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.components_used || '').toLowerCase().includes(q)
      );
    });
    const sorted = [...list];
    if (sortBy === 'title-asc') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sortBy === 'hits-desc') sorted.sort((a, b) => (b.hits || 0) - (a.hits || 0));
    return sorted;
  }, [projects, search, sortBy]);

  if (!open) return null;

  const openDetail = (proj) => {
    setActiveProject(proj);
    incrementProjectHits(proj).catch(() => {});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl border border-slate-200 overflow-hidden my-auto max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div>
            <div className="text-[11px] text-sky-300">Home › Resources › Project List</div>
            <div className="font-bold text-base leading-tight">Project List</div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-300 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeProject ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                className="text-xs font-semibold text-sky-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Project List
              </button>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800">{activeProject.category}</span>
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {(activeProject.hits || 0) + 1} views
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{activeProject.title}</h2>
                <div className="text-xs text-slate-500">Author: <b>{activeProject.author || 'TechArtMedia Engineering'}</b></div>
                {activeProject.summary && <p className="text-xs text-slate-700 leading-relaxed">{activeProject.summary}</p>}
                {activeProject.components_used && (
                  <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs">
                    <div className="font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-emerald-600" /> Components Used
                    </div>
                    <div className="text-slate-600">{activeProject.components_used}</div>
                  </div>
                )}
                {activeProject.content && (
                  <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line pt-1">
                    {activeProject.content}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-52">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search project title, category, or component..."
                    className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-medium">Sort By:</span>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-xl bg-white">
                    <option value="default">Default</option>
                    <option value="title-asc">Title (A – Z)</option>
                    <option value="hits-desc">Most Viewed</option>
                  </select>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Project Title</th>
                      <th className="px-4 py-3 font-semibold hidden sm:table-cell">Category</th>
                      <th className="px-4 py-3 font-semibold hidden md:table-cell">Author</th>
                      <th className="px-4 py-3 font-semibold text-right">Hits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleProjects.length === 0 ? (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No projects found.</td></tr>
                    ) : (
                      visibleProjects.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openDetail(p)}
                              className="font-semibold text-rose-700 hover:underline text-left cursor-pointer"
                            >
                              {p.title}
                            </button>
                            {p.summary && <div className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">{p.summary}</div>}
                          </td>
                          <td className="px-4 py-3 text-slate-600 hidden sm:table-cell">{p.category}</td>
                          <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{p.author || 'Administrator'}</td>
                          <td className="px-4 py-3 text-right font-mono text-slate-700">{p.hits || 0}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
