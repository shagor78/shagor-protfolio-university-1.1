import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Eye,
  FileText,
  MessageSquare,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react';
import { BlogComment, BlogPost } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';
import {
  addBlogComment,
  fetchBlogComments,
  formatCmsError,
  incrementBlogPostView,
  toggleBlogPostLike,
} from '../services/portfolioService';
import { sortBlogPostsNewestFirst } from '../utils/cmsValidation';
import blogHeroPortrait from '../assets/images/blog_hero_portrait_1797272530445.jpg';

interface BlogSectionProps {
  onBackToPortfolio: () => void;
}

const LIKED_STORAGE_KEY = 'portfolio_liked_posts_v1';
const VIEWED_SESSION_KEY = 'portfolio_viewed_posts_v1';
const COMMENTER_NAME_KEY = 'portfolio_commenter_name_v1';

function readStorageIdList(storage: Storage, key: string): string[] {
  try {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeStorageIdList(storage: Storage, key: string, ids: string[]) {
  try {
    storage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function BlogSection({ onBackToPortfolio }: BlogSectionProps) {
  const { publicContent } = usePortfolio();
  const { settings, blogPosts } = publicContent;

  const [activePost, setActivePost] = useState<BlogPost | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>(() =>
    typeof window !== 'undefined' ? readStorageIdList(window.localStorage, LIKED_STORAGE_KEY) : [],
  );
  const [likeOffsets, setLikeOffsets] = useState<Record<string, number>>({});
  const [viewOffsets, setViewOffsets] = useState<Record<string, number>>({});
  const [commentsByPost, setCommentsByPost] = useState<Record<string, BlogComment[]>>({});
  const [openCommentsPostIds, setOpenCommentsPostIds] = useState<Record<string, boolean>>({});
  const [savedAuthorName, setSavedAuthorName] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return window.localStorage.getItem(COMMENTER_NAME_KEY) || '';
    } catch {
      return '';
    }
  });
  const [draftNames, setDraftNames] = useState<Record<string, string>>({});
  const [draftTexts, setDraftTexts] = useState<Record<string, string>>({});
  const [commentSubmitting, setCommentSubmitting] = useState<Record<string, boolean>>({});
  const [commentError, setCommentError] = useState<Record<string, string | null>>({});

  const POSTS_PER_PAGE = 12;
  const [displayLimit, setDisplayLimit] = useState<number>(POSTS_PER_PAGE);
  const fetchedCommentsForIdsRef = useRef<Set<string>>(new Set());
  const recordedViewsRef = useRef<Set<string>>(new Set());

  const visiblePosts = useMemo(() => sortBlogPostsNewestFirst(blogPosts), [blogPosts]);
  const displayedPosts = useMemo(
    () => visiblePosts.slice(0, displayLimit),
    [visiblePosts, displayLimit],
  );
  const hasMorePosts = visiblePosts.length > displayedPosts.length;

  // Record 1 view per post per browser session when rendered in the feed
  useEffect(() => {
    if (typeof window === 'undefined' || displayedPosts.length === 0) return;
    const alreadyViewed = readStorageIdList(window.sessionStorage, VIEWED_SESSION_KEY);
    const newlyViewed: string[] = [];

    displayedPosts.forEach((post) => {
      if (recordedViewsRef.current.has(post.id) || alreadyViewed.includes(post.id)) {
        return;
      }
      recordedViewsRef.current.add(post.id);
      newlyViewed.push(post.id);
      void incrementBlogPostView(post.id);
    });

    if (newlyViewed.length > 0) {
      writeStorageIdList(window.sessionStorage, VIEWED_SESSION_KEY, [
        ...alreadyViewed,
        ...newlyViewed,
      ]);
      setViewOffsets((prev) => {
        const next = { ...prev };
        newlyViewed.forEach((id) => {
          next[id] = (next[id] || 0) + 1;
        });
        return next;
      });
    }
  }, [displayedPosts]);

  // Fetch comments incrementally only for displayed posts (scales cleanly to thousands of posts)
  useEffect(() => {
    const missingIds = displayedPosts
      .map((p) => p.id)
      .filter((id) => !fetchedCommentsForIdsRef.current.has(id));
    if (missingIds.length === 0) return;
    let active = true;
    missingIds.forEach((id) => fetchedCommentsForIdsRef.current.add(id));
    fetchBlogComments(missingIds)
      .then((fetched) => {
        if (!active) return;
        setCommentsByPost((prev) => {
          const next = { ...prev };
          for (const comment of fetched) {
            const existing = next[comment.postId] || [];
            if (!existing.some((c) => c.id === comment.id)) {
              next[comment.postId] = [...existing, comment];
            }
          }
          return next;
        });
      })
      .catch(() => {
        missingIds.forEach((id) => fetchedCommentsForIdsRef.current.delete(id));
      });
    return () => {
      active = false;
    };
  }, [displayedPosts]);

  useEffect(() => {
    if (!activePost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePost(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePost]);

  const handleToggleLike = async (postId: string) => {
    const prevLiked = likedIds;
    const currentlyLiked = prevLiked.includes(postId);
    const delta: 1 | -1 = currentlyLiked ? -1 : 1;
    const nextLiked = currentlyLiked
      ? prevLiked.filter((id) => id !== postId)
      : [...prevLiked, postId];

    setLikedIds(nextLiked);
    if (typeof window !== 'undefined') {
      writeStorageIdList(window.localStorage, LIKED_STORAGE_KEY, nextLiked);
    }
    setLikeOffsets((prev) => ({
      ...prev,
      [postId]: (prev[postId] || 0) + delta,
    }));

    const ok = await toggleBlogPostLike(postId, delta);
    if (!ok) {
      setLikedIds(prevLiked);
      if (typeof window !== 'undefined') {
        writeStorageIdList(window.localStorage, LIKED_STORAGE_KEY, prevLiked);
      }
      setLikeOffsets((prev) => ({
        ...prev,
        [postId]: (prev[postId] || 0) - delta,
      }));
    }
  };

  const handleSubmitComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const authorName = (draftNames[postId] ?? savedAuthorName).trim();
    const text = (draftTexts[postId] ?? '').trim();

    if (authorName.length < 2) {
      setCommentError((prev) => ({
        ...prev,
        [postId]: 'Please enter your name (at least 2 characters).',
      }));
      return;
    }
    if (text.length < 2) {
      setCommentError((prev) => ({
        ...prev,
        [postId]: 'Please write a comment (at least 2 characters).',
      }));
      return;
    }

    setCommentError((prev) => ({ ...prev, [postId]: null }));
    setCommentSubmitting((prev) => ({ ...prev, [postId]: true }));
    try {
      const created = await addBlogComment(postId, { authorName, text });
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), created],
      }));
      setSavedAuthorName(authorName);
      try {
        window.localStorage.setItem(COMMENTER_NAME_KEY, authorName);
      } catch {
        // Ignore storage errors
      }
      setDraftTexts((prev) => ({ ...prev, [postId]: '' }));
      setOpenCommentsPostIds((prev) => ({ ...prev, [postId]: true }));
    } catch (err) {
      setCommentError((prev) => ({
        ...prev,
        [postId]: formatCmsError(err, 'Could not submit your comment.'),
      }));
    } finally {
      setCommentSubmitting((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const getViews = (post: BlogPost) => Math.max(0, (post.views || 0) + (viewOffsets[post.id] || 0));
  const getLikes = (post: BlogPost) => Math.max(0, (post.likes || 0) + (likeOffsets[post.id] || 0));
  const getComments = (postId: string) => commentsByPost[postId] || [];

  const renderCommentsBlock = (postId: string) => {
    const postComments = getComments(postId);
    const authorValue = draftNames[postId] ?? savedAuthorName;
    const textValue = draftTexts[postId] ?? '';
    const submitting = Boolean(commentSubmitting[postId]);
    const errMsg = commentError[postId];

    return (
      <div className="border-t border-white/10 bg-[#071133]/55 px-5 py-4 space-y-4">
        <div className="text-xs font-semibold text-slate-300">
          Comments ({postComments.length})
        </div>

        {postComments.length === 0 ? (
          <p className="text-xs text-slate-400">
            No comments yet. Be the first to share your thoughts!
          </p>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {postComments.map((comment) => (
              <div
                key={comment.id}
                className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#0b1947]/80 px-3.5 py-2.5"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-sky-400/30 bg-sky-500/15 text-[11px] font-bold text-sky-300">
                  {getInitials(comment.authorName)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-white">{comment.authorName}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(comment.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-200">
                    {comment.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmitComment(e, postId)} className="space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              value={authorValue}
              onChange={(e) =>
                setDraftNames((prev) => ({ ...prev, [postId]: e.target.value }))
              }
              placeholder="Your Name"
              aria-label="Your Name"
              maxLength={80}
              className="rounded-xl border border-white/15 bg-[#0b1947] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            <div className="flex gap-2 sm:col-span-2">
              <input
                type="text"
                value={textValue}
                onChange={(e) =>
                  setDraftTexts((prev) => ({ ...prev, [postId]: e.target.value }))
                }
                placeholder="Write a comment..."
                aria-label="Write a comment"
                maxLength={1000}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0b1947] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-400 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? 'Posting...' : 'Post'}</span>
              </button>
            </div>
          </div>

          {errMsg && (
            <div
              role="alert"
              className="rounded-lg border border-rose-400/35 bg-rose-950/40 px-3 py-1.5 text-xs text-rose-200"
            >
              {errMsg}
            </div>
          )}
        </form>
      </div>
    );
  };

  return (
    <section
      id="blog"
      data-testid="blog-independent-page"
      className="min-h-[82vh] bg-[#071133] py-8 sm:py-12"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Blog Home Hero Banner */}
        <div
          data-testid="blog-hero-banner"
          className="blog-hero-banner relative overflow-hidden rounded-2xl border border-white/15 bg-[#061822] shadow-2xl"
        >
          {/* Mobile Portrait Header (< sm) */}
          <div className="relative aspect-[16/10] w-full overflow-hidden sm:hidden">
            <img
              src={blogHeroPortrait}
              alt={`${settings.fullName} — ${settings.blogTitle}`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-[74%_18%]"
            />
            <div className="blog-hero-mobile-fade absolute inset-0" aria-hidden="true" />
          </div>

          {/* Desktop / Tablet Full-Bleed Portrait Backdrop (>= sm) */}
          <img
            src={blogHeroPortrait}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-[76%_18%] sm:block"
          />
          <div
            className="blog-hero-scrim pointer-events-none absolute inset-0 hidden sm:block"
            aria-hidden="true"
          />

          {/* Editorial Overlay Copy & Back Navigation */}
          <div className="blog-hero-content relative z-10 flex flex-col justify-between px-5 pb-6 pt-3 sm:min-h-[370px] sm:p-8 lg:min-h-[420px] lg:p-10">
            <div>
              <button
                type="button"
                onClick={onBackToPortfolio}
                className="blog-hero-back-btn inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/30 px-4 py-2 text-xs font-semibold backdrop-blur-md transition-colors hover:border-sky-300/70 hover:bg-black/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                <span>{settings.blogBackLabel}</span>
              </button>
            </div>

            <div className="mt-4 max-w-[400px] sm:mt-10 lg:max-w-[425px]">
              <p className="blog-hero-eyebrow text-xs font-semibold tracking-wide sm:text-sm">
                {settings.blogEyebrow}
              </p>
              <h1 className="blog-hero-title mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl lg:text-[2.1rem] lg:leading-[1.18] text-balance">
                {settings.blogTitle}
              </h1>
              <p className="blog-hero-subtitle mt-2.5 text-sm leading-relaxed sm:text-[15px]">
                {settings.blogSubtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Facebook-Style Feed Stream */}
        {visiblePosts.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#0b1947]/70 p-10 text-center text-sm text-slate-400">
            No blog posts published yet.
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {displayedPosts.map((post) => {
              const isLiked = likedIds.includes(post.id);
              const viewCount = getViews(post);
              const likeCount = getLikes(post);
              const commentCount = getComments(post.id).length;
              const commentsOpen = Boolean(openCommentsPostIds[post.id]);
              const hasExtendedNotes = post.content.length > 0 || post.keyTakeaways.length > 0;

              return (
                <article
                  key={post.id}
                  data-testid="blog-feed-card"
                  className="overflow-hidden rounded-2xl border border-white/10 bg-[#0b1947]/90 shadow-lg"
                >
                  {/* Author Header */}
                  <div className="flex items-start justify-between gap-3 px-5 pt-5">
                    <div className="flex items-center gap-3">
                      <img
                        src={settings.heroPortraitUrl}
                        alt={settings.fullName}
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 shrink-0 rounded-full border border-sky-400/40 bg-[#071133] object-cover object-top"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-white">
                            {settings.fullName}
                          </span>
                          <span className="rounded-md border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                            {post.category}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {post.date}
                          {post.readTime ? ` · ${post.readTime}` : ''}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Short Title & Description */}
                  <div className="px-5 pt-4 pb-4">
                    <h2 className="text-lg font-bold leading-snug text-white sm:text-xl">
                      {post.title}
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-200 sm:text-[15px]">
                      {post.excerpt}
                    </p>
                  </div>

                  {/* Attached Image or Video (Full-Bleed Feed Media) */}
                  {post.mediaUrl && post.mediaType === 'image' && (
                    <div className="border-y border-white/10 bg-[#050d28]">
                      <img
                        src={post.mediaUrl}
                        alt={post.title}
                        referrerPolicy="no-referrer"
                        onClick={() => hasExtendedNotes && setActivePost(post)}
                        className={`max-h-[520px] w-full object-cover ${
                          hasExtendedNotes ? 'cursor-pointer' : ''
                        }`}
                      />
                    </div>
                  )}

                  {post.mediaUrl && post.mediaType === 'video' && (
                    <div className="border-y border-white/10 bg-black">
                      <video
                        src={post.mediaUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="max-h-[520px] w-full"
                      />
                    </div>
                  )}

                  {/* Views, Likes & Comments Counts Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 text-xs text-slate-400">
                    <div className="flex items-center gap-4">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <ThumbsUp className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        <span>
                          {likeCount} {likeCount === 1 ? 'Like' : 'Likes'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsPostIds((prev) => ({
                            ...prev,
                            [post.id]: !prev[post.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 tabular-nums hover:text-white cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        <span>
                          {commentCount} {commentCount === 1 ? 'Comment' : 'Comments'}
                        </span>
                      </button>
                    </div>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Eye className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>
                        {viewCount} {viewCount === 1 ? 'View' : 'Views'}
                      </span>
                    </span>
                  </div>

                  {/* Interactive Footer Actions */}
                  <div className="grid grid-cols-3 border-t border-white/10 divide-x divide-white/10">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post.id)}
                      aria-pressed={isLiked}
                      className={`flex items-center justify-center gap-2 py-3 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                        isLiked
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <ThumbsUp
                        className={`h-4 w-4 ${isLiked ? 'fill-sky-400 text-sky-400' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isLiked ? 'Liked' : 'Like'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setOpenCommentsPostIds((prev) => ({
                          ...prev,
                          [post.id]: !prev[post.id],
                        }))
                      }
                      aria-expanded={commentsOpen}
                      className={`flex items-center justify-center gap-2 py-3 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                        commentsOpen
                          ? 'bg-sky-500/15 text-sky-300'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <MessageSquare className="h-4 w-4 text-sky-300" aria-hidden="true" />
                      <span>Comment</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActivePost(post)}
                      className="flex items-center justify-center gap-2 py-3 text-xs font-semibold text-slate-300 transition-colors hover:bg-white/5 hover:text-white cursor-pointer sm:text-sm"
                    >
                      <FileText className="h-4 w-4 text-sky-300" aria-hidden="true" />
                      <span className="truncate">{settings.blogReadMoreLabel || 'Read Full Note'}</span>
                    </button>
                  </div>

                  {commentsOpen && renderCommentsBlock(post.id)}
                </article>
              );
            })}

            {hasMorePosts && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setDisplayLimit((prev) => prev + POSTS_PER_PAGE)}
                  className="inline-flex items-center gap-2 rounded-full border border-sky-400/35 bg-sky-500/15 px-6 py-2.5 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/25 hover:text-white cursor-pointer sm:text-sm"
                >
                  <span>
                    Load Older Posts ({visiblePosts.length - displayedPosts.length} more)
                  </span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full Post Reader Modal */}
      {activePost && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blog-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setActivePost(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/15 bg-[#0b1947] p-6 shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
                  <span className="text-sky-300">{activePost.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activePost.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{getViews(activePost)} views</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{getLikes(activePost)} likes</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{getComments(activePost.id).length} comments</span>
                </div>
                <h3
                  id="blog-modal-title"
                  className="mt-2 text-xl font-bold text-white sm:text-2xl"
                >
                  {activePost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Close post reader"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {activePost.mediaUrl && activePost.mediaType === 'image' && (
              <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-[#071133]">
                <img
                  src={activePost.mediaUrl}
                  alt={activePost.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[380px] w-full object-contain"
                />
              </div>
            )}

            {activePost.mediaUrl && activePost.mediaType === 'video' && (
              <div className="mt-5 overflow-hidden rounded-xl border border-white/10 bg-black">
                <video
                  src={activePost.mediaUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="max-h-[380px] w-full"
                />
              </div>
            )}

            <p className="mt-5 whitespace-pre-line text-sm font-medium leading-relaxed text-white sm:text-base">
              {activePost.excerpt}
            </p>

            {activePost.content.length > 0 && (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {activePost.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            )}

            {activePost.keyTakeaways.length > 0 && (
              <div className="mt-6 rounded-xl border border-sky-400/20 bg-sky-950/35 p-4">
                <h4 className="flex items-center gap-2 text-sm font-bold text-sky-300">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Key Takeaways
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-sm text-slate-200">
                  {activePost.keyTakeaways.map((point) => (
                    <li key={point}>· {point}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-6 -mx-6 sm:-mx-8">
              {renderCommentsBlock(activePost.id)}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => handleToggleLike(activePost.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  likedIds.includes(activePost.id)
                    ? 'border-sky-400/40 bg-sky-500/20 text-sky-200'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {likedIds.includes(activePost.id) ? 'Liked' : 'Like'} ({getLikes(activePost)})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-400 transition-colors cursor-pointer"
              >
                Close Post
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
