import React, { useCallback, useEffect, useState } from 'react';
import { Check, Inbox, Mail, RefreshCw, Trash2 } from 'lucide-react';
import { ContactMessageItem, SiteSettings } from '../../data/resumeData';
import {
  deleteContactMessage,
  fetchContactMessages,
  updateContactMessageStatus,
} from '../../services/portfolioService';
import { SectionHeadingEditor } from './SiteSettingsEditors';

interface InboxEditorProps {
  settings: SiteSettings;
  onSavedSettings: () => Promise<void>;
  onMessagesChanged?: (unreadCount: number) => void;
}

export function InboxEditor({
  settings,
  onSavedSettings,
  onMessagesChanged,
}: InboxEditorProps) {
  const [messages, setMessages] = useState<ContactMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'archived'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchContactMessages();
      setMessages(list);
      onMessagesChanged?.(list.filter((m) => m.status === 'unread').length);
    } finally {
      setLoading(false);
    }
  }, [onMessagesChanged]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const handleStatusChange = async (
    id: string,
    nextStatus: 'unread' | 'read' | 'archived',
  ) => {
    await updateContactMessageStatus(id, nextStatus);
    await loadMessages();
  };

  const handleDelete = async (id: string) => {
    await deleteContactMessage(id);
    setConfirmDeleteId(null);
    await loadMessages();
  };

  const visibleMessages =
    filter === 'all' ? messages : messages.filter((m) => m.status === filter);

  return (
    <div className="space-y-6">
      <SectionHeadingEditor
        title="Contact Section Text & Button"
        settings={settings}
        onSaved={onSavedSettings}
        fields={[
          { key: 'contactEyebrow', label: 'Section Eyebrow' },
          { key: 'contactSubmitLabel', label: 'Submit Button Label' },
          { key: 'contactTitle', label: 'Section Headline', multiline: true },
          { key: 'contactSubtitle', label: 'Section Subtitle', multiline: true },
        ]}
      />

      <div className="rounded-2xl border border-white/10 bg-[#0b1947]/85 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-sky-400" aria-hidden="true" />
            <div>
              <h3 className="text-base font-bold text-white">
                Visitor Inquiries ({messages.length})
              </h3>
              <p className="text-xs text-slate-400">
                Messages submitted via your public Contact form.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'unread', 'read', 'archived'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                  filter === tab
                    ? 'bg-sky-500 text-white'
                    : 'border border-white/10 bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => void loadMessages()}
              aria-label="Refresh messages"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-slate-400">Loading messages...</div>
        ) : visibleMessages.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#071133]/60 py-10 text-center text-sm text-slate-400">
            No messages in this view yet.
          </div>
        ) : (
          <div className="space-y-3">
            {visibleMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 transition-colors ${
                  msg.status === 'unread'
                    ? 'border-sky-400/40 bg-[#102464]/80'
                    : 'border-white/10 bg-[#071133]/75'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">{msg.subject}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          msg.status === 'unread'
                            ? 'bg-sky-500/20 text-sky-300'
                            : msg.status === 'read'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-slate-500/20 text-slate-300'
                        }`}
                      >
                        {msg.status}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-300">
                      From <span className="font-semibold text-white">{msg.name}</span> ({msg.email})
                      {msg.createdAt && (
                        <span className="text-slate-400">
                          {' '}
                          · {new Date(msg.createdAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-500/20"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Reply</span>
                    </a>
                    {msg.status !== 'read' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(msg.id, 'read')}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Read</span>
                      </button>
                    )}
                    {msg.status !== 'archived' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(msg.id, 'archived')}
                        className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
                      >
                        Archive
                      </button>
                    )}

                    {confirmDeleteId === msg.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(msg.id)}
                          className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(msg.id)}
                        aria-label={`Delete message ${msg.subject}`}
                        className="rounded-lg border border-rose-400/25 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap rounded-lg border border-white/10 bg-[#0b1947]/70 p-3 text-sm leading-relaxed text-slate-200">
                  {msg.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
