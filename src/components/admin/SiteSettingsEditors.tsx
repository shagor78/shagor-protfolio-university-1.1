import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, Plus, Save, Trash2 } from 'lucide-react';
import { PortfolioContent, SiteSettings } from '../../data/resumeData';
import {
  deleteUnreferencedStorageAsset,
  formatCmsError,
  saveSiteSettings,
} from '../../services/portfolioService';
import { MediaUploadField } from './MediaUploadField';

interface SettingsFormProps {
  settings: SiteSettings;
  portfolioContent?: PortfolioContent;
  onSaved: () => Promise<void>;
}

function InputField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-300">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
      />
    </div>
  );
}

function TextareaField({
  id,
  label,
  value,
  onChange,
  rows = 3,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-300">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#071133] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/35"
      />
    </div>
  );
}

export function ProfileNavbarEditor({ settings, portfolioContent, onSaved }: SettingsFormProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const update = <K extends keyof SiteSettings>(key: K, val: SiteSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const prevResumeUrl = settings.resumePdfUrl;
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveSiteSettings(draft);
      if (portfolioContent && prevResumeUrl && prevResumeUrl !== draft.resumePdfUrl) {
        void deleteUnreferencedStorageAsset(portfolioContent, prevResumeUrl, {
          collection: 'settings',
          field: 'resumePdfUrl',
        });
      }
      await onSaved();
      setStatusMsg({ type: 'ok', text: 'Brand, profile, and resume PDF saved.' });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: formatCmsError(err, 'Failed to save settings.'),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-white">Identity &amp; Contact Profile</h3>
          <p className="text-xs text-slate-400">
            Update your brand name, title, availability badge, portrait image, and social links.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InputField id="set-brandName" label="Navbar Brand Name" value={draft.brandName} onChange={(v) => update('brandName', v)} />
          <InputField id="set-fullName" label="Full Name" value={draft.fullName} onChange={(v) => update('fullName', v)} />
          <InputField id="set-role" label="Headline Role" value={draft.role} onChange={(v) => update('role', v)} />
          <InputField id="set-availability" label="Availability Badge (blank to hide)" value={draft.availability} onChange={(v) => update('availability', v)} />
          <InputField id="set-email" label="Public Email" value={draft.email} onChange={(v) => update('email', v)} type="email" />
          <InputField id="set-phone" label="Phone Number" value={draft.phone} onChange={(v) => update('phone', v)} />
          <InputField id="set-location" label="Location" value={draft.location} onChange={(v) => update('location', v)} />
          <InputField id="set-linkedin" label="LinkedIn URL" value={draft.linkedin} onChange={(v) => update('linkedin', v)} />
          <InputField id="set-github" label="GitHub URL" value={draft.github} onChange={(v) => update('github', v)} />
          <InputField id="set-portrait" label="Hero Portrait Image Path / URL" value={draft.heroPortraitUrl} onChange={(v) => update('heroPortraitUrl', v)} />
          <InputField id="set-footerResume" label="Footer Resume Link Label" value={draft.footerResumeLabel} onChange={(v) => update('footerResumeLabel', v)} />
        </div>
      </div>

      {/* Resume PDF Uploader from PC */}
      <div className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
        <div>
          <h3 className="text-base font-bold text-white">Resume / CV PDF Upload</h3>
          <p className="text-xs text-slate-400">
            Upload your latest Resume PDF directly from your computer. Visitors can preview and download it from Hero, Contact, and Footer.
          </p>
        </div>

        <MediaUploadField
          id="set-resume-upload"
          label="Resume PDF File"
          helperText="Accepted: PDF up to 15 MB"
          kind="resume"
          accept="application/pdf,.pdf"
          value={draft.resumePdfUrl}
          fileName={draft.resumeFileName}
          onUploaded={({ url, fileName }) => {
            const prevResumeUrl = draft.resumePdfUrl;
            const nextSettings: SiteSettings = {
              ...draft,
              resumePdfUrl: url,
              resumeFileName: fileName,
            };
            setDraft(nextSettings);
            setStatusMsg(null);
            setSaving(true);
            void saveSiteSettings(nextSettings)
              .then(() => {
                if (portfolioContent && prevResumeUrl && prevResumeUrl !== url) {
                  void deleteUnreferencedStorageAsset(portfolioContent, prevResumeUrl, {
                    collection: 'settings',
                    field: 'resumePdfUrl',
                  });
                }
                return onSaved();
              })
              .then(() => {
                setStatusMsg({
                  type: 'ok',
                  text: `Resume "${fileName}" uploaded and saved to your live portfolio.`,
                });
              })
              .catch((err) => {
                setStatusMsg({
                  type: 'err',
                  text: formatCmsError(err, 'Uploaded PDF, but failed to save settings.'),
                });
              })
              .finally(() => setSaving(false));
          }}
          onUrlChange={(url) => update('resumePdfUrl', url)}
        />

        <div className="max-w-md">
          <InputField
            id="set-resume-filename"
            label="Download Filename"
            value={draft.resumeFileName}
            onChange={(v) => update('resumeFileName', v)}
            placeholder="MD_Shagor_Islam_DevOps_Resume_2026.pdf"
          />
        </div>
      </div>

      {statusMsg && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMsg.type === 'ok'
              ? 'border-emerald-400/30 bg-emerald-950/40 text-emerald-200'
              : 'border-rose-400/30 bg-rose-950/40 text-rose-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Brand & Resume'}</span>
        </button>
      </div>
    </form>
  );
}

export function HeroCopyEditor({ settings, onSaved }: SettingsFormProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveSiteSettings(draft);
      await onSaved();
      setStatusMsg({ type: 'ok', text: 'Hero copy & button labels updated.' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: formatCmsError(err, 'Failed to save hero copy.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <div>
        <h3 className="text-base font-bold text-white">Hero Text &amp; CTA Buttons</h3>
        <p className="text-xs text-slate-400">
          Edit the greeting, intro summary, and action button labels on the home screen.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InputField id="hero-greeting" label="Greeting Line" value={draft.heroGreeting} onChange={(v) => setDraft({ ...draft, heroGreeting: v })} />
        <InputField id="hero-cta1" label="Primary Button" value={draft.heroPrimaryCta} onChange={(v) => setDraft({ ...draft, heroPrimaryCta: v })} />
        <InputField id="hero-cta2" label="Secondary Button" value={draft.heroSecondaryCta} onChange={(v) => setDraft({ ...draft, heroSecondaryCta: v })} />
        <InputField id="hero-cta3" label="Resume Button" value={draft.heroResumeCta} onChange={(v) => setDraft({ ...draft, heroResumeCta: v })} />
      </div>

      <TextareaField id="hero-bio" label="Hero Bio Paragraph" value={draft.heroBio} onChange={(v) => setDraft({ ...draft, heroBio: v })} rows={3} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {statusMsg ? (
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              statusMsg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {statusMsg.type === 'ok' && <Check className="h-4 w-4" aria-hidden="true" />}
            {statusMsg.text}
          </span>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Hero Copy'}</span>
        </button>
      </div>
    </form>
  );
}

export function AboutCopyEditor({ settings, onSaved }: SettingsFormProps) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const updateParagraph = (idx: number, val: string) => {
    const next = [...draft.aboutParagraphs];
    next[idx] = val;
    setDraft({ ...draft, aboutParagraphs: next });
  };

  const addParagraph = () => {
    setDraft({ ...draft, aboutParagraphs: [...draft.aboutParagraphs, ''] });
  };

  const removeParagraph = (idx: number) => {
    setDraft({
      ...draft,
      aboutParagraphs: draft.aboutParagraphs.filter((_, i) => i !== idx),
    });
  };

  const moveParagraph = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draft.aboutParagraphs.length) return;
    const next = [...draft.aboutParagraphs];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setDraft({ ...draft, aboutParagraphs: next });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveSiteSettings(draft);
      await onSaved();
      setStatusMsg({ type: 'ok', text: 'About narrative and card visibility saved.' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: formatCmsError(err, 'Failed to save About settings.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">About Narrative, Goal &amp; Visibility</h3>
          <p className="text-xs text-slate-400">
            Show or hide the Education &amp; Training sections, edit biography paragraphs, and customize headings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDraft({ ...draft, showEducationSection: !draft.showEducationSection })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              draft.showEducationSection !== false
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
            }`}
          >
            {draft.showEducationSection !== false ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Education Box: Visible</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Education Box: Hidden</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setDraft({ ...draft, showTrainingSection: !draft.showTrainingSection })}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              draft.showTrainingSection !== false
                ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
            }`}
          >
            {draft.showTrainingSection !== false ? (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Training Courses: Visible</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Training Courses: Hidden</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InputField id="ab-eyebrow" label="Section Eyebrow" value={draft.aboutEyebrow} onChange={(v) => setDraft({ ...draft, aboutEyebrow: v })} />
        <InputField id="ab-eduTitle" label="Education Box Title" value={draft.aboutEducationTitle} onChange={(v) => setDraft({ ...draft, aboutEducationTitle: v })} />
        <InputField id="ab-trainTitle" label="Training Box Title" value={draft.aboutTrainingTitle} onChange={(v) => setDraft({ ...draft, aboutTrainingTitle: v })} />
        <InputField id="ab-goalTitle" label="Goal Card Title" value={draft.aboutGoalTitle} onChange={(v) => setDraft({ ...draft, aboutGoalTitle: v })} />
      </div>

      <InputField id="ab-title" label="About Section Headline" value={draft.aboutTitle} onChange={(v) => setDraft({ ...draft, aboutTitle: v })} />
      <TextareaField id="ab-goal" label="Goal Card Text" value={draft.aboutGoalText} onChange={(v) => setDraft({ ...draft, aboutGoalText: v })} rows={2} />

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            Biography Paragraphs ({draft.aboutParagraphs.length})
          </span>
          <button
            type="button"
            onClick={addParagraph}
            className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Paragraph</span>
          </button>
        </div>

        {draft.aboutParagraphs.map((para, idx) => (
          <div key={idx} className="rounded-xl border border-white/10 bg-[#071133]/70 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor={`ab-p-${idx}`} className="text-[11px] font-semibold text-sky-300">
                Paragraph {idx + 1}
              </label>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveParagraph(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move paragraph ${idx + 1} up`}
                  className="rounded-md p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => moveParagraph(idx, 1)}
                  disabled={idx === draft.aboutParagraphs.length - 1}
                  aria-label={`Move paragraph ${idx + 1} down`}
                  className="rounded-md p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => removeParagraph(idx)}
                  aria-label={`Remove paragraph ${idx + 1}`}
                  className="rounded-md p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
            <textarea
              id={`ab-p-${idx}`}
              rows={3}
              value={para}
              onChange={(e) => updateParagraph(idx, e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#0b1947] px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {statusMsg ? (
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              statusMsg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {statusMsg.type === 'ok' && <Check className="h-4 w-4" aria-hidden="true" />}
            {statusMsg.text}
          </span>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save About Settings'}</span>
        </button>
      </div>
    </form>
  );
}

export function SectionHeadingEditor({
  title,
  fields,
  settings,
  onSaved,
}: {
  title: string;
  fields: { key: keyof SiteSettings; label: string; multiline?: boolean }[];
  settings: SiteSettings;
  onSaved: () => Promise<void>;
}) {
  const [draft, setDraft] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await saveSiteSettings(draft);
      await onSaved();
      setStatusMsg({ type: 'ok', text: 'Saved' });
    } catch (err) {
      setStatusMsg({ type: 'err', text: formatCmsError(err, 'Failed to save section headings.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="rounded-xl border border-white/10 bg-[#0b1947]/80 p-6 space-y-4">
      <h3 className="text-base font-bold text-white">{title}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {fields.map((field) =>
          field.multiline ? (
            <div key={String(field.key)} className="sm:col-span-2">
              <TextareaField
                id={`sec-${String(field.key)}`}
                label={field.label}
                value={String(draft[field.key] ?? '')}
                onChange={(v) => setDraft({ ...draft, [field.key]: v })}
                rows={2}
              />
            </div>
          ) : (
            <InputField
              key={String(field.key)}
              id={`sec-${String(field.key)}`}
              label={field.label}
              value={String(draft[field.key] ?? '')}
              onChange={(v) => setDraft({ ...draft, [field.key]: v })}
            />
          ),
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {statusMsg ? (
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
              statusMsg.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {statusMsg.type === 'ok' && <Check className="h-4 w-4" aria-hidden="true" />}
            {statusMsg.text}
          </span>
        ) : (
          <span />
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Save Headings'}</span>
        </button>
      </div>
    </form>
  );
}
