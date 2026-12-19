import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  MessageSquare,
  Plus,
  Save,
  Search,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import {
  BlogComment,
  BlogPost,
  EducationItem,
  ExperienceItem,
  HeroStackTile,
  HeroStat,
  PortfolioContent,
  ProjectItem,
  SkillCategory,
  TrainingCourseItem,
  VisibilityStatus,
} from '../../data/resumeData';
import {
  deleteBlogComment,
  deleteCmsDocument,
  deleteUnreferencedStorageAsset,
  fetchBlogComments,
  formatCmsError,
  saveBlogPost,
  saveEducationItem,
  saveExperienceItem,
  saveHeroStackTile,
  saveHeroStat,
  saveProjectItem,
  saveSkillCategory,
  saveTrainingCourse,
} from '../../services/portfolioService';
import {
  joinLines,
  slugifyId,
  sortBlogPostsNewestFirst,
  splitCommaOrLineList,
  splitLines,
} from '../../utils/cmsValidation';
import {
  downloadFileSafely,
  isPdfAssetUrl,
  openFileInNewTabSafely,
} from '../../utils/mediaUtils';
import { MediaUploadField } from './MediaUploadField';
import { PdfCanvasViewer } from '../PdfCanvasViewer';

interface EditorActionRowProps {
  id: string;
  label: string;
  visibility?: VisibilityStatus;
  visibleLabel?: string;
  hiddenLabel?: string;
  onEdit: () => void;
  onToggleVisibility: () => Promise<void>;
  onDelete: () => Promise<void>;
}

function ItemActions({
  id,
  label,
  visibility = 'public',
  visibleLabel = 'Visible',
  hiddenLabel = 'Hidden',
  onEdit,
  onToggleVisibility,
  onDelete,
}: EditorActionRowProps) {
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => void onToggleVisibility()}
        aria-label={`${visibility === 'draft' ? 'Show' : 'Hide'} ${label}`}
        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
          visibility === 'draft'
            ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
            : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
        }`}
      >
        {visibility === 'draft' ? (
          <>
            <EyeOff className="h-3 w-3" aria-hidden="true" />
            <span>{hiddenLabel}</span>
          </>
        ) : (
          <>
            <Eye className="h-3 w-3" aria-hidden="true" />
            <span>{visibleLabel}</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${label}`}
        className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20 cursor-pointer"
      >
        <Edit3 className="h-3 w-3" aria-hidden="true" />
        <span>Edit</span>
      </button>

      {confirming ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirming(false);
              void onDelete();
            }}
            aria-label={`Confirm delete ${label}`}
            className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
          >
            Confirm
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="rounded-lg border border-white/15 px-2 py-1.5 text-[11px] text-slate-300 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${label} (${id})`}
          className="inline-flex items-center justify-center rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function StatusAlert({ message }: { message: { type: 'ok' | 'err'; text: string } | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
        message.type === 'ok'
          ? 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200'
          : 'border-rose-400/30 bg-rose-950/40 text-rose-200'
      }`}
    >
      {message.text}
    </div>
  );
}

/* 1. HERO STATS EDITOR */
export function HeroStatsEditor({
  items,
  onSaved,
}: {
  items: HeroStat[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<HeroStat | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startNew = () =>
    setEditing({
      id: `stat-${Date.now()}`,
      value: '',
      label: '',
      icon: 'briefcase',
      order: items.length,
      visibility: 'public',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.value.trim() || !editing.label.trim()) {
      setStatus({ type: 'err', text: 'Value and label are required.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await saveHeroStat(editing);
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'KPI stat saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Hero Bottom KPI Bar ({items.length})</h3>
          <p className="text-xs text-slate-400">Add, edit, or remove KPI cards displayed at the bottom of Home.</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add KPI Stat</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="stat-val" className="block text-xs font-semibold text-slate-300">Value</label>
              <input
                id="stat-val"
                value={editing.value}
                onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                placeholder="e.g. 2+ Years"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="stat-lbl" className="block text-xs font-semibold text-slate-300">Label</label>
              <input
                id="stat-lbl"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                placeholder="e.g. DevOps & Cloud Engineering"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="stat-icon" className="block text-xs font-semibold text-slate-300">Icon</label>
              <select
                id="stat-icon"
                value={editing.icon}
                onChange={(e) => setEditing({ ...editing, icon: e.target.value as HeroStat['icon'] })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              >
                <option value="briefcase">Briefcase</option>
                <option value="servers">Code / Servers</option>
                <option value="graduation">Graduation</option>
                <option value="award">Award</option>
              </select>
            </div>
            <div>
              <label htmlFor="stat-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input
                id="stat-ord"
                type="number"
                value={editing.order ?? 0}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Stat'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm font-bold text-white">{item.value}</div>
              <div className="text-xs text-slate-400 tabular-nums">{item.label} · Order #{item.order ?? 0}</div>
            </div>
            <ItemActions
              id={item.id}
              label={item.value}
              visibility={item.visibility}
              onEdit={() => setEditing(item)}
              onToggleVisibility={async () => {
                try {
                  await saveHeroStat({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update KPI stat visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('heroStats', item.id);
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete KPI stat.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 2. HERO STACK TILES EDITOR */
export function HeroStackTilesEditor({
  items,
  skillCategories,
  onSaved,
}: {
  items: HeroStackTile[];
  skillCategories: SkillCategory[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<HeroStackTile | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startNew = () =>
    setEditing({
      id: `tile-${Date.now()}`,
      label: 'aws',
      iconKey: 'aws',
      targetSkillCategory: skillCategories[0]?.title ?? 'Cloud & Infrastructure',
      showLabel: true,
      order: items.length,
      visibility: 'public',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.label.trim()) return;
    setSaving(true);
    setStatus(null);
    try {
      await saveHeroStackTile(editing);
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Hero stack tile saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Hero Technology Tiles ({items.length})</h3>
          <p className="text-xs text-slate-400">Manage the right-side floating stack grid and where clicking each tile scrolls.</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Stack Tile</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="tile-lbl" className="block text-xs font-semibold text-slate-300">Label</label>
              <input
                id="tile-lbl"
                value={editing.label}
                onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="tile-icon" className="block text-xs font-semibold text-slate-300">Icon</label>
              <select
                id="tile-icon"
                value={editing.iconKey}
                onChange={(e) => setEditing({ ...editing, iconKey: e.target.value as HeroStackTile['iconKey'] })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              >
                {(['aws', 'docker', 'kubernetes', 'linux', 'bash', 'github', 'grafana', 'terraform'] as const).map((k) => (
                  <option key={k} value={k}>{k}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tile-target" className="block text-xs font-semibold text-slate-300">Target Skill Category</label>
              <input
                id="tile-target"
                value={editing.targetSkillCategory}
                onChange={(e) => setEditing({ ...editing, targetSkillCategory: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="tile-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input
                id="tile-ord"
                type="number"
                value={editing.order ?? 0}
                onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.showLabel)}
              onChange={(e) => setEditing({ ...editing, showLabel: e.target.checked })}
              className="rounded border-white/20"
            />
            <span>Show text label beneath icon</span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Tile'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#071133]/60 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{item.label}</div>
              <div className="text-[11px] text-slate-400 truncate">Icon: {item.iconKey} → {item.targetSkillCategory}</div>
            </div>
            <ItemActions
              id={item.id}
              label={item.label}
              visibility={item.visibility}
              onEdit={() => setEditing(item)}
              onToggleVisibility={async () => {
                try {
                  await saveHeroStackTile({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update stack tile visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('heroStackTiles', item.id);
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete stack tile.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 3. EDUCATION & TRAINING COURSES EDITORS */
export function EducationEditor({
  items,
  onSaved,
}: {
  items: EducationItem[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<EducationItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startNew = () => {
    setStatus(null);
    setEditing({
      id: `edu-${Date.now()}`,
      degree: '',
      institution: '',
      period: '',
      detail: '',
      order: items.length,
      visibility: 'public',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.degree.trim()) {
      setStatus({ type: 'err', text: 'Degree / Program is required.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await saveEducationItem(editing);
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Education entry saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to save education entry.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Education Entries — University &amp; Diploma ({items.length})</h3>
          <p className="text-xs text-slate-400">
            Hide University, Diploma, or any entry individually in 1 click using the Visible / Hidden toggle, or add/edit degrees.
          </p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Education</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="edu-deg" className="block text-xs font-semibold text-slate-300">Degree / Program</label>
              <input id="edu-deg" value={editing.degree} onChange={(e) => setEditing({ ...editing, degree: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="edu-inst" className="block text-xs font-semibold text-slate-300">Institution</label>
              <input id="edu-inst" value={editing.institution} onChange={(e) => setEditing({ ...editing, institution: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="edu-per" className="block text-xs font-semibold text-slate-300">Period / Status</label>
              <input id="edu-per" value={editing.period} onChange={(e) => setEditing({ ...editing, period: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="edu-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input id="edu-ord" type="number" value={editing.order ?? 0} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums" />
            </div>
          </div>
          <div>
            <label htmlFor="edu-det" className="block text-xs font-semibold text-slate-300">Detail / Summary</label>
            <textarea id="edu-det" rows={2} value={editing.detail} onChange={(e) => setEditing({ ...editing, detail: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Education'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm font-bold text-white">{item.degree}</div>
              <div className="text-xs text-slate-400">{item.institution} · {item.period}</div>
            </div>
            <ItemActions
              id={item.id}
              label={item.degree}
              visibility={item.visibility}
              visibleLabel="Visible on Site"
              hiddenLabel="Hidden"
              onEdit={() => {
                setStatus(null);
                setEditing(item);
              }}
              onToggleVisibility={async () => {
                try {
                  await saveEducationItem({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update education visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('educationItems', item.id);
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete education entry.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function deriveTitleFromFileName(fileName: string): string {
  const withoutExt = fileName.replace(/\.[^.]+$/, '');
  const spaced = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return '';
  return spaced.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function TrainingCoursesEditor({
  items,
  portfolioContent,
  onSaved,
}: {
  items: TrainingCourseItem[];
  portfolioContent?: PortfolioContent;
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<TrainingCourseItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startNew = () => {
    setStatus(null);
    setEditing({
      id: `course-${Date.now()}`,
      title: '',
      provider: '',
      certificateImage: '',
      certificateFileName: '',
      order: items.length,
      visibility: 'public',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim()) {
      setStatus({ type: 'err', text: 'Please enter a course title before saving.' });
      return;
    }
    const previousUrl = items.find((item) => item.id === editing.id)?.certificateImage || '';
    const nextUrl = editing.certificateImage.trim();
    setSaving(true);
    setStatus(null);
    try {
      await saveTrainingCourse({
        ...editing,
        title: editing.title.trim(),
        provider: editing.provider.trim() || 'Certification',
        certificateImage: nextUrl,
        certificateFileName: editing.certificateFileName.trim(),
      });
      if (portfolioContent && previousUrl && previousUrl !== nextUrl) {
        void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
          collection: 'trainingCourses',
          id: editing.id,
        });
      }
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Training course and certificate saved.' });
    } catch (err) {
      setStatus({
        type: 'err',
        text: formatCmsError(err, 'Failed to save training course.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Training Courses &amp; Certificate Uploads ({items.length})</h3>
          <p className="text-xs text-slate-400">
            Upload certificate images or PDFs directly from your computer for each training course.
          </p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Course</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="crs-title" className="block text-xs font-semibold text-slate-300">Course Title</label>
              <input id="crs-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="e.g. System Security" className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="crs-prov" className="block text-xs font-semibold text-slate-300">Institute / Provider</label>
              <input id="crs-prov" value={editing.provider} onChange={(e) => setEditing({ ...editing, provider: e.target.value })} placeholder="e.g. Cisco Networking Academy" className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="crs-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input id="crs-ord" type="number" value={editing.order ?? 0} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums" />
            </div>
          </div>

          <MediaUploadField
            id="crs-upload"
            label="Certificate File (Image or PDF)"
            helperText="Accepted: PNG, JPG, WEBP, SVG, or PDF (auto-optimized for cloud sync)"
            kind="certificate"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,application/pdf,.pdf,.png,.jpg,.jpeg,.webp,.svg"
            value={editing.certificateImage}
            fileName={editing.certificateFileName}
            onUploaded={async ({ url, fileName }) => {
              const suggestedTitle = editing.title.trim() || deriveTitleFromFileName(fileName);
              const updated: TrainingCourseItem = {
                ...editing,
                title: suggestedTitle,
                provider: editing.provider.trim() || 'Certification',
                certificateImage: url,
                certificateFileName: fileName,
              };
              setEditing(updated);
              const previousUrl = editing.certificateImage;
              const existsInList = items.some((item) => item.id === updated.id);
              if (existsInList && updated.title.trim()) {
                setSaving(true);
                setStatus(null);
                try {
                  await saveTrainingCourse(updated);
                  if (portfolioContent && previousUrl && previousUrl !== url) {
                    void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
                      collection: 'trainingCourses',
                      id: updated.id,
                    });
                  }
                  await onSaved();
                  setStatus({ type: 'ok', text: `Certificate "${fileName}" uploaded and saved.` });
                } catch (err) {
                  setEditing(editing);
                  setStatus({
                    type: 'err',
                    text: formatCmsError(err, 'Uploaded, but saving failed. Previous certificate preserved.'),
                  });
                } finally {
                  setSaving(false);
                }
              } else {
                setStatus({ type: 'ok', text: `Certificate "${fileName}" uploaded — click Save Course to publish.` });
              }
            }}
            onUrlChange={(url) => setEditing({ ...editing, certificateImage: url })}
            onClear={() => setEditing({ ...editing, certificateImage: '', certificateFileName: '' })}
          />

          <div>
            <label htmlFor="crs-file" className="block text-xs font-semibold text-slate-300">Display / Download Filename</label>
            <input id="crs-file" value={editing.certificateFileName} onChange={(e) => setEditing({ ...editing, certificateFileName: e.target.value })} placeholder="certificate.pdf" className="mt-1 w-full max-w-md rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Course'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => {
          const isPdf = isPdfAssetUrl(item.certificateImage, item.certificateFileName);
          return (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#071133]">
                  {isPdf && item.certificateImage ? (
                    <PdfCanvasViewer url={item.certificateImage} maxPages={1} thumbnail />
                  ) : item.certificateImage ? (
                    <img
                      src={item.certificateImage}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="h-4 w-4 text-sky-400" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{item.title}</div>
                  <div className="truncate text-xs text-sky-300">
                    {item.provider}
                    {item.certificateFileName ? ` · ${item.certificateFileName}` : ''}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {item.certificateImage && (
                  <>
                    <button
                      type="button"
                      onClick={() => openFileInNewTabSafely(item.certificateImage)}
                      aria-label={`View ${item.title} certificate in a new tab`}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/15 hover:text-white cursor-pointer"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadFileSafely(
                          item.certificateImage,
                          item.certificateFileName || `${item.title}.${isPdf ? 'pdf' : 'png'}`,
                          isPdf ? '.pdf' : '.png',
                        )
                      }
                      aria-label={`Download ${item.title} certificate`}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-white/15 hover:text-white cursor-pointer"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      <span>Download</span>
                    </button>
                  </>
                )}
                <ItemActions
                  id={item.id}
                  label={item.title}
                  visibility={item.visibility}
                  onEdit={() => {
                    setStatus(null);
                    setEditing(item);
                  }}
                  onToggleVisibility={async () => {
                    try {
                      await saveTrainingCourse({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                      await onSaved();
                    } catch (err) {
                      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update visibility.') });
                    }
                  }}
                  onDelete={async () => {
                    try {
                      await deleteCmsDocument('trainingCourses', item.id);
                      if (portfolioContent && item.certificateImage) {
                        void deleteUnreferencedStorageAsset(portfolioContent, item.certificateImage, {
                          collection: 'trainingCourses',
                          id: item.id,
                        });
                      }
                      await onSaved();
                    } catch (err) {
                      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete course.') });
                    }
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 4. EXPERIENCE EDITOR */
export function ExperienceEditor({
  items,
  onSaved,
}: {
  items: ExperienceItem[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<ExperienceItem | null>(null);
  const [tagsText, setTagsText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openEditor = (item: ExperienceItem) => {
    setStatus(null);
    setEditing({ ...item });
    setTagsText(item.tags.join(', '));
    setHighlightsText(joinLines(item.highlights));
  };

  const startNew = () =>
    openEditor({
      id: `exp-${Date.now()}`,
      role: '',
      company: '',
      location: 'Dhaka, Bangladesh',
      period: '',
      badgeText: '',
      badgeTone: 'sky',
      tags: [],
      highlights: [],
      order: items.length,
      visibility: 'public',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.role.trim() || !editing.company.trim()) {
      setStatus({ type: 'err', text: 'Role title and company are required.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      const payload: ExperienceItem = {
        ...editing,
        id: editing.id || slugifyId(editing.role, 'exp'),
        tags: splitCommaOrLineList(tagsText),
        highlights: splitLines(highlightsText),
      };
      await saveExperienceItem(payload);
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Experience entry saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to save experience entry.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Work Experience &amp; Training Tabs ({items.length})</h3>
          <p className="text-xs text-slate-400">Manage roles, companies, tags, and bullet points.</p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Role</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">Edit Experience Entry</h4>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close editor" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="exp-role" className="block text-xs font-semibold text-slate-300">Role Title</label>
              <input id="exp-role" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="exp-comp" className="block text-xs font-semibold text-slate-300">Company / Institute</label>
              <input id="exp-comp" value={editing.company} onChange={(e) => setEditing({ ...editing, company: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="exp-loc" className="block text-xs font-semibold text-slate-300">Location</label>
              <input id="exp-loc" value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="exp-per" className="block text-xs font-semibold text-slate-300">Period</label>
              <input id="exp-per" value={editing.period} onChange={(e) => setEditing({ ...editing, period: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="exp-badge" className="block text-xs font-semibold text-slate-300">Badge Text (optional)</label>
              <input id="exp-badge" value={editing.badgeText || ''} onChange={(e) => setEditing({ ...editing, badgeText: e.target.value })} placeholder="e.g. Current Role" className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="exp-tone" className="block text-xs font-semibold text-slate-300">Badge Tone</label>
                <select id="exp-tone" value={editing.badgeTone || 'sky'} onChange={(e) => setEditing({ ...editing, badgeTone: e.target.value as 'emerald' | 'sky' })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-2.5 py-2 text-sm text-white">
                  <option value="emerald">Emerald</option>
                  <option value="sky">Sky</option>
                </select>
              </div>
              <div>
                <label htmlFor="exp-ord" className="block text-xs font-semibold text-slate-300">Order</label>
                <input id="exp-ord" type="number" value={editing.order ?? 0} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-2.5 py-2 text-sm text-white tabular-nums" />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="exp-tags" className="block text-xs font-semibold text-slate-300">Tech Stack Tags (comma-separated)</label>
            <input id="exp-tags" value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>

          <div>
            <label htmlFor="exp-hl" className="block text-xs font-semibold text-slate-300">Responsibility Bullet Points (one per line)</label>
            <textarea id="exp-hl" rows={6} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Experience'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div>
              <div className="text-sm font-bold text-white">{item.role}</div>
              <div className="text-xs text-slate-400 tabular-nums">{item.company} · {item.period} · {item.highlights.length} bullets</div>
            </div>
            <ItemActions
              id={item.id}
              label={item.role}
              visibility={item.visibility}
              onEdit={() => openEditor(item)}
              onToggleVisibility={async () => {
                try {
                  await saveExperienceItem({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update experience visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('experiences', item.id);
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete experience entry.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 5. PROJECTS EDITOR */
export function ProjectsEditor({
  items,
  portfolioContent,
  onSaved,
}: {
  items: ProjectItem[];
  portfolioContent?: PortfolioContent;
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [stackText, setStackText] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [deliverablesText, setDeliverablesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openEditor = (item: ProjectItem) => {
    setStatus(null);
    setEditing({ ...item });
    setStackText(item.stack.join(', '));
    setHighlightsText(joinLines(item.architectureHighlights));
    setDeliverablesText(joinLines(item.deliverables));
  };

  const startNew = () =>
    openEditor({
      id: `proj-${Date.now()}`,
      title: '',
      category: 'Cloud & IaC',
      summary: '',
      impact: '',
      image: '',
      repoUrl: 'https://github.com/shagor78',
      stack: [],
      architectureHighlights: [],
      deliverables: [],
      order: items.length,
      visibility: 'public',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim() || !editing.summary.trim()) {
      setStatus({ type: 'err', text: 'Please enter a project title and summary.' });
      return;
    }
    const previousUrl = items.find((item) => item.id === editing.id)?.image || '';
    const nextUrl = (editing.image || '').trim();
    setSaving(true);
    setStatus(null);
    try {
      await saveProjectItem({
        ...editing,
        image: nextUrl,
        stack: splitCommaOrLineList(stackText),
        architectureHighlights: splitLines(highlightsText),
        deliverables: splitLines(deliverablesText),
      });
      if (portfolioContent && previousUrl && previousUrl !== nextUrl) {
        void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
          collection: 'projects',
          id: editing.id,
        });
      }
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Project saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to save project.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Projects ({items.length})</h3>
          <p className="text-xs text-slate-400">Add, edit, or delete portfolio project cards and architecture visuals.</p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Project</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">
              {items.some((p) => p.id === editing.id) ? 'Edit Project' : 'Add Project'}
            </h4>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close project form" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="prj-title" className="block text-xs font-semibold text-slate-300">Project Title</label>
              <input id="prj-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="prj-cat" className="block text-xs font-semibold text-slate-300">Category</label>
              <input id="prj-cat" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Cloud & IaC" className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="prj-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input id="prj-ord" type="number" value={editing.order ?? 0} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums" />
            </div>
            <div>
              <label htmlFor="prj-repo" className="block text-xs font-semibold text-slate-300">GitHub URL</label>
              <input id="prj-repo" value={editing.repoUrl} onChange={(e) => setEditing({ ...editing, repoUrl: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="prj-impact" className="block text-xs font-semibold text-slate-300">Outcome / Impact</label>
              <input id="prj-impact" value={editing.impact} onChange={(e) => setEditing({ ...editing, impact: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          <MediaUploadField
            id="prj-img"
            label="Project Cover Image (Optional)"
            helperText="Upload a screenshot or architecture diagram (PNG, JPG, WEBP, GIF, SVG) or paste a URL."
            kind="project"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.png,.jpg,.jpeg,.webp,.gif,.svg"
            value={editing.image || ''}
            mediaTypeHint="image"
            onUploaded={async ({ url, fileName }) => {
              const previousUrl = editing.image || '';
              const updated: ProjectItem = {
                ...editing,
                image: url,
                stack: splitCommaOrLineList(stackText),
                architectureHighlights: splitLines(highlightsText),
                deliverables: splitLines(deliverablesText),
              };
              const existsInList = items.some((p) => p.id === updated.id);
              if (existsInList && updated.title.trim() && updated.summary.trim()) {
                setSaving(true);
                setStatus(null);
                try {
                  await saveProjectItem(updated);
                  setEditing(updated);
                  if (portfolioContent && previousUrl && previousUrl !== url) {
                    void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
                      collection: 'projects',
                      id: updated.id,
                    });
                  }
                  await onSaved();
                  setStatus({ type: 'ok', text: `Project image "${fileName}" uploaded and saved.` });
                } catch (err) {
                  setStatus({
                    type: 'err',
                    text: formatCmsError(err, 'Uploaded image, but failed to save project. Previous image preserved.'),
                  });
                } finally {
                  setSaving(false);
                }
              } else {
                setEditing(updated);
                setStatus({ type: 'ok', text: `Image "${fileName}" uploaded — click Save Project to publish.` });
              }
            }}
            onUrlChange={(url) => setEditing({ ...editing, image: url })}
            onClear={() => setEditing({ ...editing, image: '' })}
          />

          <div>
            <label htmlFor="prj-sum" className="block text-xs font-semibold text-slate-300">Summary</label>
            <textarea id="prj-sum" rows={2} value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>

          <div>
            <label htmlFor="prj-stack" className="block text-xs font-semibold text-slate-300">Tech Stack Tags (comma-separated)</label>
            <input id="prj-stack" value={stackText} onChange={(e) => setStackText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="prj-hl" className="block text-xs font-semibold text-slate-300">Architecture Highlights (one per line)</label>
              <textarea id="prj-hl" rows={4} value={highlightsText} onChange={(e) => setHighlightsText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="prj-del" className="block text-xs font-semibold text-slate-300">Key Deliverables (one per line)</label>
              <textarea id="prj-del" rows={4} value={deliverablesText} onChange={(e) => setDeliverablesText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Project'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#071133]">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{item.title}</div>
                <div className="truncate text-xs text-slate-400">{item.category} · {item.stack.slice(0, 4).join(', ')}</div>
              </div>
            </div>
            <ItemActions
              id={item.id}
              label={item.title}
              visibility={item.visibility}
              onEdit={() => openEditor(item)}
              onToggleVisibility={async () => {
                try {
                  await saveProjectItem({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update project visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('projects', item.id);
                  if (portfolioContent && item.image) {
                    void deleteUnreferencedStorageAsset(portfolioContent, item.image, {
                      collection: 'projects',
                      id: item.id,
                    });
                  }
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete project.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 6. SKILLS EDITOR */
export function SkillsEditor({
  items,
  onSaved,
}: {
  items: SkillCategory[];
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<SkillCategory | null>(null);
  const [skillsText, setSkillsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const openEditor = (item: SkillCategory) => {
    setStatus(null);
    setEditing({ ...item });
    setSkillsText(item.skills.join(', '));
  };

  const startNew = () =>
    openEditor({
      id: `skill-${Date.now()}`,
      title: '',
      group: 'Cloud & IaC',
      skills: [],
      order: items.length,
      visibility: 'public',
    });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim()) {
      setStatus({ type: 'err', text: 'Skill category title is required.' });
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await saveSkillCategory({
        ...editing,
        skills: splitCommaOrLineList(skillsText),
      });
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Skill category saved.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to save skill category.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Skill Categories &amp; Badges ({items.length})</h3>
          <p className="text-xs text-slate-400">Add or update skill cards, filter groups, and individual tools.</p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Skill Card</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sk-title" className="block text-xs font-semibold text-slate-300">Card Title</label>
              <input id="sk-title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="sk-grp" className="block text-xs font-semibold text-slate-300">Filter Group</label>
              <input id="sk-grp" value={editing.group} onChange={(e) => setEditing({ ...editing, group: e.target.value })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label htmlFor="sk-ord" className="block text-xs font-semibold text-slate-300">Order</label>
              <input id="sk-ord" type="number" value={editing.order ?? 0} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white tabular-nums" />
            </div>
          </div>
          <div>
            <label htmlFor="sk-list" className="block text-xs font-semibold text-slate-300">Skills List (comma-separated or one per line)</label>
            <textarea id="sk-list" rows={3} value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save Skills'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/10">
        {items.map((item) => (
          <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm font-bold text-white">{item.title}</div>
              <div className="text-xs text-slate-400 tabular-nums">{item.group} · {item.skills.length} skills ({item.skills.slice(0, 4).join(', ')})</div>
            </div>
            <ItemActions
              id={item.id}
              label={item.title}
              visibility={item.visibility}
              onEdit={() => openEditor(item)}
              onToggleVisibility={async () => {
                try {
                  await saveSkillCategory({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update skill category visibility.') });
                }
              }}
              onDelete={async () => {
                try {
                  await deleteCmsDocument('skillCategories', item.id);
                  await onSaved();
                } catch (err) {
                  setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete skill category.') });
                }
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

/* 7. FACEBOOK-STYLE BLOG POSTS EDITOR WITH IMAGE/VIDEO UPLOAD & VIEWS/LIKES */
const ADMIN_BLOG_PAGE_SIZE = 25;

export function BlogPostsEditor({
  items,
  portfolioContent,
  onSaved,
}: {
  items: BlogPost[];
  portfolioContent?: PortfolioContent;
  onSaved: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, BlogComment[]>>({});
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(ADMIN_BLOG_PAGE_SIZE);
  const fetchedCommentIdsRef = useRef<Set<string>>(new Set());

  const sortedItems = useMemo(() => sortBlogPostsNewestFirst(items), [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedItems;
    return sortedItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.date.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q),
    );
  }, [sortedItems, searchQuery]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleLimit),
    [filteredItems, visibleLimit],
  );
  const hasMorePosts = visibleItems.length < filteredItems.length;

  useEffect(() => {
    const missingIds = visibleItems
      .map((p) => p.id)
      .filter((id) => !fetchedCommentIdsRef.current.has(id));
    if (missingIds.length === 0) return;

    let active = true;
    missingIds.forEach((id) => fetchedCommentIdsRef.current.add(id));

    fetchBlogComments(missingIds)
      .then((fetched) => {
        if (!active) return;
        setCommentsByPost((prev) => {
          const next = { ...prev };
          for (const id of missingIds) {
            next[id] = [];
          }
          for (const c of fetched) {
            if (!next[c.postId]) next[c.postId] = [];
            next[c.postId] = [...next[c.postId], c];
          }
          return next;
        });
      })
      .catch(() => {
        missingIds.forEach((id) => fetchedCommentIdsRef.current.delete(id));
      });
    return () => {
      active = false;
    };
  }, [visibleItems]);

  const loadCommentsForPostIfNeeded = (postId: string) => {
    if (fetchedCommentIdsRef.current.has(postId)) return;
    fetchedCommentIdsRef.current.add(postId);
    fetchBlogComments([postId])
      .then((fetched) => {
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: fetched.filter((c) => c.postId === postId),
        }));
      })
      .catch(() => {
        fetchedCommentIdsRef.current.delete(postId);
      });
  };

  const openEditor = (item: BlogPost) => {
    setStatus(null);
    setEditing({ ...item });
  };

  const startNew = () => {
    const minOrder = items.reduce(
      (min, post) => Math.min(min, typeof post.order === 'number' ? post.order : 0),
      0,
    );
    openEditor({
      id: `post-${Date.now()}`,
      title: '',
      category: 'Cloud & IaC',
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      readTime: '3 min read',
      excerpt: '',
      mediaUrl: '',
      mediaType: 'none',
      views: 0,
      likes: 0,
      keyTakeaways: [],
      content: [],
      order: minOrder - 1,
      visibility: 'public',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.title.trim() || !editing.excerpt.trim()) {
      setStatus({ type: 'err', text: 'Please enter a short title and description.' });
      return;
    }
    const previousUrl = items.find((item) => item.id === editing.id)?.mediaUrl || '';
    const nextUrl = (editing.mediaUrl || '').trim();
    setSaving(true);
    setStatus(null);
    try {
      await saveBlogPost({
        ...editing,
        mediaUrl: nextUrl,
        category: editing.category.trim() || 'Cloud & IaC',
        date:
          editing.date.trim() ||
          new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
      });
      if (portfolioContent && previousUrl && previousUrl !== nextUrl) {
        void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
          collection: 'blogPosts',
          id: editing.id,
        });
      }
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Blog post published and saved to database.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to save blog post.') });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      await deleteBlogComment(postId, commentId);
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
      }));
      setStatus({ type: 'ok', text: 'Comment removed.' });
    } catch (err) {
      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to remove comment.') });
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Social-Style Blog Posts ({items.length})</h3>
          <p className="text-xs text-slate-400">
            Create posts with a short title, description, photo or video — newest posts appear first automatically.
          </p>
        </div>
        <button type="button" onClick={startNew} className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Create New Post</span>
        </button>
      </div>

      <StatusAlert message={status} />

      {editing && (
        <form onSubmit={handleSave} className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-white">
              {items.some((p) => p.id === editing.id) ? 'Edit Blog Post' : 'Create Blog Post'}
            </h4>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close blog post form" className="text-slate-400 hover:text-white cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="blg-title" className="block text-xs font-semibold text-slate-300">Short Title</label>
              <input
                id="blg-title"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g. Zero-Downtime Docker Swarm Rollout"
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label htmlFor="blg-cat" className="block text-xs font-semibold text-slate-300">Topic / Tag</label>
              <input
                id="blg-cat"
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="blg-exc" className="block text-xs font-semibold text-slate-300">Post Description (Feed Caption)</label>
            <textarea
              id="blg-exc"
              rows={3}
              value={editing.excerpt}
              onChange={(e) => setEditing({ ...editing, excerpt: e.target.value })}
              placeholder="Write your update, story, or engineering tip just like a Facebook post..."
              className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
            />
          </div>

          {/* Photo or Video Upload from PC */}
          <MediaUploadField
            id="blg-media-upload"
            label="Post Photo or Video (Optional)"
            helperText="Accepted: PNG, JPG, WEBP, GIF, MP4, WEBM, MOV"
            kind="blog"
            accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            value={editing.mediaUrl}
            mediaTypeHint={editing.mediaType}
            onUploaded={async ({ url, fileName, mediaType }) => {
              const previousUrl = editing.mediaUrl;
              const updated: BlogPost = {
                ...editing,
                mediaUrl: url,
                mediaType: mediaType === 'video' ? 'video' : 'image',
              };
              const existsInList = items.some((p) => p.id === updated.id);
              if (existsInList && updated.title.trim() && updated.excerpt.trim()) {
                setSaving(true);
                setStatus(null);
                try {
                  await saveBlogPost(updated);
                  setEditing(updated);
                  if (portfolioContent && previousUrl && previousUrl !== url) {
                    void deleteUnreferencedStorageAsset(portfolioContent, previousUrl, {
                      collection: 'blogPosts',
                      id: updated.id,
                    });
                  }
                  await onSaved();
                  setStatus({ type: 'ok', text: `Media "${fileName}" uploaded and saved to post.` });
                } catch (err) {
                  setStatus({
                    type: 'err',
                    text: formatCmsError(err, 'Uploaded media, but failed to save post. Previous media preserved.'),
                  });
                } finally {
                  setSaving(false);
                }
              } else {
                setEditing(updated);
                setStatus({ type: 'ok', text: `Media "${fileName}" uploaded — click Publish Post to save.` });
              }
            }}
            onUrlChange={(url) => {
              const lower = url.toLowerCase();
              const inferred: BlogPost['mediaType'] = !url.trim()
                ? 'none'
                : lower.endsWith('.mp4') || lower.endsWith('.webm') || lower.endsWith('.mov')
                  ? 'video'
                  : 'image';
              setEditing({ ...editing, mediaUrl: url, mediaType: inferred });
            }}
            onClear={() => setEditing({ ...editing, mediaUrl: '', mediaType: 'none' })}
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer">
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{saving ? 'Publishing...' : 'Publish Post'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleLimit(ADMIN_BLOG_PAGE_SIZE);
            }}
            placeholder="Search posts by title, category, or date..."
            aria-label="Search blog posts"
            className="w-full rounded-lg border border-white/15 bg-[#071133] py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <span className="text-xs text-slate-400 tabular-nums">
          Showing {visibleItems.length} of {filteredItems.length} posts
        </span>
      </div>

      <div className="divide-y divide-white/10">
        {visibleItems.map((item) => {
          const postComments = commentsByPost[item.id] || [];
          const commentsExpanded = expandedCommentsPostId === item.id;
          return (
            <div key={item.id} className="py-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#071133]">
                    {item.mediaUrl && item.mediaType === 'video' ? (
                      <Film className="h-4 w-4 text-violet-300" aria-hidden="true" />
                    ) : item.mediaUrl && item.mediaType === 'image' ? (
                      <img
                        src={item.mediaUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">{item.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
                      <span>{item.category} · {item.date}</span>
                      <span className="inline-flex items-center gap-1 text-sky-300">
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.views || 0} views
                      </span>
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.likes || 0} likes
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!commentsExpanded) {
                            loadCommentsForPostIfNeeded(item.id);
                          }
                          setExpandedCommentsPostId(commentsExpanded ? null : item.id);
                        }}
                        className="inline-flex items-center gap-1 text-sky-300 hover:underline cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{postComments.length} comments</span>
                      </button>
                    </div>
                  </div>
                </div>

                <ItemActions
                  id={item.id}
                  label={item.title}
                  visibility={item.visibility}
                  onEdit={() => openEditor(item)}
                  onToggleVisibility={async () => {
                    try {
                      await saveBlogPost({ ...item, visibility: item.visibility === 'draft' ? 'public' : 'draft' });
                      await onSaved();
                    } catch (err) {
                      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to update post visibility.') });
                    }
                  }}
                  onDelete={async () => {
                    try {
                      await deleteCmsDocument('blogPosts', item.id);
                      if (portfolioContent && item.mediaUrl) {
                        void deleteUnreferencedStorageAsset(portfolioContent, item.mediaUrl, {
                          collection: 'blogPosts',
                          id: item.id,
                        });
                      }
                      await onSaved();
                    } catch (err) {
                      setStatus({ type: 'err', text: formatCmsError(err, 'Failed to delete blog post.') });
                    }
                  }}
                />
              </div>

              {commentsExpanded && (
                <div className="rounded-xl border border-white/10 bg-[#071133]/75 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Comments on &ldquo;{item.title}&rdquo; ({postComments.length})</span>
                    <button
                      type="button"
                      onClick={() => setExpandedCommentsPostId(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Hide
                    </button>
                  </div>
                  {postComments.length === 0 ? (
                    <p className="text-xs text-slate-400">No comments yet on this post.</p>
                  ) : (
                    <div className="space-y-2">
                      {postComments.map((c) => (
                        <div
                          key={c.id}
                          className="flex items-start justify-between gap-3 rounded-lg border border-white/10 bg-[#0b1947]/70 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white">
                              {c.authorName}{' '}
                              <span className="font-normal text-slate-400">
                                · {new Date(c.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-300 whitespace-pre-wrap break-words">
                              {c.text}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteComment(item.id, c.id)}
                            aria-label={`Delete comment by ${c.authorName}`}
                            className="shrink-0 rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="py-8 text-center text-xs text-slate-400">
            No blog posts match your search.
          </div>
        )}
      </div>

      {hasMorePosts && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleLimit((prev) => prev + ADMIN_BLOG_PAGE_SIZE)}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 cursor-pointer"
          >
            Load {Math.min(ADMIN_BLOG_PAGE_SIZE, filteredItems.length - visibleItems.length)} More Posts (
            {filteredItems.length - visibleItems.length} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
