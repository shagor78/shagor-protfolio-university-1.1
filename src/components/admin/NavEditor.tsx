import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Link2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { NavItem } from '../../data/resumeData';
import {
  deleteCmsDocument,
  saveNavItem,
  saveNavItemsOrder,
} from '../../services/portfolioService';
import { isSafeNavTarget, slugifyId } from '../../utils/cmsValidation';

interface NavEditorProps {
  items: NavItem[];
  onSaved: () => Promise<void>;
}

const SECTION_PRESETS = [
  { label: 'Home (#home)', value: '#home' },
  { label: 'About (#about)', value: '#about' },
  { label: 'Experience (#experience)', value: '#experience' },
  { label: 'Projects (#projects)', value: '#projects' },
  { label: 'Skills (#skills)', value: '#skills' },
  { label: 'Blog Post Page (#blog)', value: '#blog' },
  { label: 'Contact (#contact)', value: '#contact' },
];

export function NavEditor({ items, onSaved }: NavEditorProps) {
  const sortedItems = [...items].sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

  const [editing, setEditing] = useState<NavItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const startNew = () => {
    setStatus(null);
    setEditing({
      id: `nav-${Date.now()}`,
      label: '',
      target: '#about',
      variant: 'link',
      order: sortedItems.length,
      visibility: 'public',
    });
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (!editing.label.trim()) {
      setStatus({ type: 'err', text: 'Navigation label is required.' });
      return;
    }
    if (!isSafeNavTarget(editing.target)) {
      setStatus({
        type: 'err',
        text: 'Target must be a section anchor (e.g. #about), relative path (/...), or https:// URL.',
      });
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      const nextId = editing.id || slugifyId(editing.label, 'nav');
      await saveNavItem({
        ...editing,
        id: nextId,
        label: editing.label.trim(),
        target: editing.target.trim(),
      });
      await onSaved();
      setEditing(null);
      setStatus({ type: 'ok', text: 'Navigation item saved.' });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save navigation item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedItems.length) return;
    const reordered = [...sortedItems];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const normalized = reordered.map((item, i) => ({ ...item, order: i }));

    setSaving(true);
    setStatus(null);
    try {
      await saveNavItemsOrder(normalized);
      await onSaved();
      setStatus({ type: 'ok', text: `Moved "${moved.label}" to position #${targetIdx + 1}.` });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update navigation order.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (item: NavItem) => {
    setSaving(true);
    setStatus(null);
    try {
      await saveNavItem({
        ...item,
        visibility: item.visibility === 'draft' ? 'public' : 'draft',
      });
      await onSaved();
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to toggle visibility.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: NavItem) => {
    setSaving(true);
    setStatus(null);
    try {
      await deleteCmsDocument('navItems', item.id);
      setConfirmDeleteId(null);
      await onSaved();
      setStatus({ type: 'ok', text: `Removed "${item.label}" from navbar.` });
    } catch (err) {
      setStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to remove navigation item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const visibleLinks = sortedItems.filter((i) => i.visibility !== 'draft' && i.variant !== 'cta');
  const visibleCtas = sortedItems.filter((i) => i.visibility !== 'draft' && i.variant === 'cta');

  return (
    <div className="space-y-6">
      {/* Live Miniature Navbar Preview */}
      <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">Live Navbar Preview</h3>
            <p className="text-xs text-slate-400">
              Links appear centered; CTA buttons appear on the right. Drag-free up/down buttons set exact positions.
            </p>
          </div>
          <span className="text-xs font-medium text-sky-300 tabular-nums">
            {visibleLinks.length + visibleCtas.length} visible items
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#081948] px-4 py-3">
          <span className="text-sm font-bold text-white">Brand</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleLinks.map((link) => (
              <span
                key={link.id}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200"
              >
                {link.label}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleCtas.map((cta) => (
              <span
                key={cta.id}
                className="rounded-full border border-sky-400/40 bg-sky-500/20 px-3 py-1 text-xs font-semibold text-white"
              >
                {cta.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main Nav Manager */}
      <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white">
              Navbar Items &amp; Positions ({sortedItems.length})
            </h3>
            <p className="text-xs text-slate-400">
              Add new links, edit labels or destinations, reorder left-to-right position, hide, or delete items.
            </p>
          </div>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-400 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Navbar Item</span>
          </button>
        </div>

        {status && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
              status.type === 'ok'
                ? 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200'
                : 'border-rose-400/30 bg-rose-950/40 text-rose-200'
            }`}
          >
            {status.text}
          </div>
        )}

        {editing && (
          <form
            onSubmit={(e) => void handleSaveItem(e)}
            className="rounded-xl border border-sky-400/35 bg-[#071133] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white">
                {items.some((i) => i.id === editing.id) ? 'Edit Navbar Item' : 'Add Navbar Item'}
              </h4>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close navbar item form"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="nav-edit-label" className="block text-xs font-semibold text-slate-300">
                  Link Label
                </label>
                <input
                  id="nav-edit-label"
                  value={editing.label}
                  onChange={(e) => setEditing({ ...editing, label: e.target.value })}
                  placeholder="e.g. Services or Blog Post"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="nav-edit-preset" className="block text-xs font-semibold text-slate-300">
                  Quick Section Preset
                </label>
                <select
                  id="nav-edit-preset"
                  value={SECTION_PRESETS.some((p) => p.value === editing.target) ? editing.target : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') {
                      setEditing({ ...editing, target: e.target.value });
                    }
                  }}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
                >
                  {SECTION_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                  <option value="custom">Custom Anchor or URL</option>
                </select>
              </div>

              <div>
                <label htmlFor="nav-edit-target" className="block text-xs font-semibold text-slate-300">
                  Target Anchor / URL
                </label>
                <input
                  id="nav-edit-target"
                  value={editing.target}
                  onChange={(e) => setEditing({ ...editing, target: e.target.value })}
                  placeholder="#about or https://..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-3 py-2 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="nav-edit-var" className="block text-xs font-semibold text-slate-300">
                    Placement Style
                  </label>
                  <select
                    id="nav-edit-var"
                    value={editing.variant}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        variant: e.target.value === 'cta' ? 'cta' : 'link',
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-2.5 py-2 text-sm text-white"
                  >
                    <option value="link">Center Link</option>
                    <option value="cta">Right Button</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="nav-edit-ord" className="block text-xs font-semibold text-slate-300">
                    Position #
                  </label>
                  <input
                    id="nav-edit-ord"
                    type="number"
                    min={0}
                    value={editing.order ?? 0}
                    onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
                    className="mt-1 w-full rounded-lg border border-white/15 bg-[#0b1947] px-2.5 py-2 text-sm text-white tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.visibility !== 'draft'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      visibility: e.target.checked ? 'public' : 'draft',
                    })
                  }
                  className="rounded border-white/20"
                />
                <span>Visible in website navigation bar</span>
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{saving ? 'Saving...' : 'Save Item'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="divide-y divide-white/10">
          {sortedItems.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#071133] text-xs font-bold text-sky-300 tabular-nums">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{item.label}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        item.variant === 'cta'
                          ? 'bg-violet-500/20 text-violet-200 border border-violet-400/25'
                          : 'bg-sky-500/15 text-sky-200 border border-sky-400/20'
                      }`}
                    >
                      {item.variant === 'cta' ? 'Right Button' : 'Center Link'}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                    <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.target}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0 || saving}
                  onClick={() => void handleMove(idx, -1)}
                  aria-label={`Move ${item.label} up`}
                  title="Move earlier in navbar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === sortedItems.length - 1 || saving}
                  onClick={() => void handleMove(idx, 1)}
                  aria-label={`Move ${item.label} down`}
                  title="Move later in navbar"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleToggleVisibility(item)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    item.visibility === 'draft'
                      ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                      : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                  }`}
                >
                  {item.visibility === 'draft' ? (
                    <>
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                      <span>Hidden</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      <span>Visible</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setEditing(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                >
                  <Edit3 className="h-3 w-3" aria-hidden="true" />
                  <span>Edit</span>
                </button>

                {confirmDeleteId === item.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleDelete(item)}
                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-white/15 px-2 py-1.5 text-[11px] text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(item.id)}
                    aria-label={`Delete ${item.label}`}
                    className="inline-flex items-center justify-center rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
