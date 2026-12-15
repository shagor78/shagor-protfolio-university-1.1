import React, { useMemo, useState } from 'react';
import { BlogComment, PortfolioContent } from '../../data/resumeData';
import { ThemeMode } from '../../utils/portfolioLogic';

interface AdminAnalyticsChartsProps {
  content: PortfolioContent;
  comments: BlogComment[];
  theme: ThemeMode;
}

const SLICE_COLORS = [
  '#10b981', // emerald
  '#3b82f6', // blue
  '#f59e0b', // amber
  '#ec4899', // pink
  '#8b5cf6', // violet
  '#06b6d4', // cyan
];

function shortLabel(text: string, maxLen = 14): string {
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

export function AdminAnalyticsCharts({
  content,
  comments,
  theme,
}: AdminAnalyticsChartsProps) {
  const [donutMetric, setDonutMetric] = useState<'views' | 'posts' | 'projects'>('views');
  const [hoveredPostIndex, setHoveredPostIndex] = useState<number | null>(null);

  const isLight = theme === 'light';
  const cardCls = isLight
    ? 'rounded-xl border border-[#e6d5d8] bg-white p-5 shadow-xs'
    : 'rounded-xl border border-white/10 bg-[#0b1947]/80 p-5';
  const titleCls = isLight ? 'text-sm font-bold text-[#1f1d24]' : 'text-sm font-bold text-white';
  const mutedCls = isLight ? 'text-xs text-[#6e626c]' : 'text-xs text-slate-400';
  const gridStroke = isLight ? 'rgba(148, 163, 184, 0.28)' : 'rgba(255, 255, 255, 0.1)';
  const axisLabelFill = isLight ? '#64748b' : '#94a3b8';

  const commentCountByPost = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of comments) {
      counts[c.postId] = (counts[c.postId] || 0) + 1;
    }
    return counts;
  }, [comments]);

  const postSeries = useMemo(() => {
    return content.blogPosts.slice(0, 8).map((post) => {
      const postComments = commentCountByPost[post.id] || 0;
      const likes = Math.max(0, post.likes || 0);
      return {
        id: post.id,
        title: post.title,
        shortTitle: shortLabel(post.title, 13),
        date: post.date,
        category: post.category || 'General',
        views: Math.max(0, post.views || 0),
        likes,
        comments: postComments,
        engagement: likes + postComments,
        visibility: post.visibility || 'public',
      };
    });
  }, [content.blogPosts, commentCountByPost]);

  // 1. Line Chart Geometry (Views vs Engagement)
  const lineWidth = 520;
  const lineHeight = 200;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = lineWidth - padL - padR;
  const plotH = lineHeight - padT - padB;
  const maxViews = Math.max(10, ...postSeries.map((p) => Math.max(p.views, p.engagement)));
  const yCeiling = Math.ceil(maxViews / 5) * 5;

  const getPointX = (idx: number, total: number) =>
    total <= 1 ? padL + plotW / 2 : padL + (idx / (total - 1)) * plotW;
  const getPointY = (val: number) => padT + plotH - (val / yCeiling) * plotH;

  const viewsPolyline = postSeries
    .map((p, idx) => `${getPointX(idx, postSeries.length)},${getPointY(p.views)}`)
    .join(' ');
  const engagementPolyline = postSeries
    .map((p, idx) => `${getPointX(idx, postSeries.length)},${getPointY(p.engagement)}`)
    .join(' ');

  // 2. Donut Chart Breakdown
  const donutSlices = useMemo(() => {
    const map = new Map<string, number>();
    if (donutMetric === 'views') {
      for (const p of content.blogPosts) {
        const key = p.category || 'General';
        map.set(key, (map.get(key) || 0) + Math.max(0, p.views || 0));
      }
    } else if (donutMetric === 'posts') {
      for (const p of content.blogPosts) {
        const key = p.category || 'General';
        map.set(key, (map.get(key) || 0) + 1);
      }
    } else {
      for (const proj of content.projects) {
        const key = proj.category || 'Projects';
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    const entries = Array.from(map.entries()).filter(([, v]) => v > 0);
    const total = entries.reduce((sum, [, v]) => sum + v, 0);
    let cumulative = 0;
    return {
      total,
      slices: entries.map(([label, value], i) => {
        const pct = total > 0 ? value / total : 0;
        const startPct = cumulative;
        cumulative += pct;
        return {
          label,
          value,
          pct,
          startPct,
          color: SLICE_COLORS[i % SLICE_COLORS.length],
        };
      }),
    };
  }, [content.blogPosts, content.projects, donutMetric]);

  // 3. Content Uploads & Post Status (Published vs Draft across sections)
  const contentStatusGroups = useMemo(() => {
    const groups = [
      { label: 'Blog Posts', items: content.blogPosts },
      { label: 'Projects', items: content.projects },
      { label: 'Certs', items: content.trainingCourses },
      { label: 'Skills', items: content.skillCategories },
      { label: 'Experience', items: content.experiences },
    ];
    return groups.map((g) => ({
      label: g.label,
      published: g.items.filter((i) => i.visibility !== 'draft').length,
      draft: g.items.filter((i) => i.visibility === 'draft').length,
    }));
  }, [
    content.blogPosts,
    content.projects,
    content.trainingCourses,
    content.skillCategories,
    content.experiences,
  ]);
  const maxSectionCount = Math.max(
    4,
    ...contentStatusGroups.map((g) => Math.max(g.published, g.draft)),
  );
  const sectionCeiling = Math.ceil(maxSectionCount / 2) * 2;

  const donutRadius = 62;
  const donutCircumference = 2 * Math.PI * donutRadius;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2" data-testid="admin-analytics-charts">
      {/* Chart 1: Post Views & Engagement Trends */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={titleCls}>Post Views &amp; Engagement</h3>
            <p className={mutedCls}>
              {hoveredPostIndex !== null && postSeries[hoveredPostIndex]
                ? `${postSeries[hoveredPostIndex].title}: ${postSeries[hoveredPostIndex].views} views · ${postSeries[hoveredPostIndex].likes} likes · ${postSeries[hoveredPostIndex].comments} comments`
                : 'Views vs Likes & Comments across published posts'}
            </p>
          </div>
        </div>

        {postSeries.length === 0 ? (
          <div className="flex h-52 items-center justify-center text-xs text-slate-400">
            Publish blog posts to see view trends.
          </div>
        ) : (
          <div className="mt-3">
            <svg viewBox={`0 0 ${lineWidth} ${lineHeight}`} className="w-full h-auto overflow-visible">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH - t * plotH;
                const tickVal = Math.round(t * yCeiling);
                return (
                  <g key={t}>
                    <line x1={padL} x2={lineWidth - padR} y1={y} y2={y} stroke={gridStroke} strokeWidth={1} />
                    <text
                      x={padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill={axisLabelFill}
                    >
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {postSeries.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={viewsPolyline}
                  />
                  <polyline
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={engagementPolyline}
                  />
                </>
              )}

              {postSeries.map((p, idx) => {
                const cx = getPointX(idx, postSeries.length);
                const cyViews = getPointY(p.views);
                const cyEng = getPointY(p.engagement);
                return (
                  <g
                    key={p.id}
                    onMouseEnter={() => setHoveredPostIndex(idx)}
                    onMouseLeave={() => setHoveredPostIndex(null)}
                    className="cursor-pointer"
                  >
                    <circle cx={cx} cy={cyViews} r={4} fill="#10b981" stroke={isLight ? '#fff' : '#0b1947'} strokeWidth={1.5} />
                    <circle cx={cx} cy={cyEng} r={4} fill="#3b82f6" stroke={isLight ? '#fff' : '#0b1947'} strokeWidth={1.5} />
                    <text
                      x={cx}
                      y={lineHeight - 10}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill={axisLabelFill}
                    >
                      {p.date}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex items-center justify-center gap-5 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="h-2.5 w-2.5 rounded-xs border-2 border-[#10b981] bg-[#10b981]/20" />
                <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Post Views</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="h-2.5 w-2.5 rounded-xs border-2 border-[#3b82f6] bg-[#3b82f6]/20" />
                <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Likes &amp; Comments</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Chart 2: Engagement by Post (Grouped Bar Chart) */}
      <div className={cardCls}>
        <div>
          <h3 className={titleCls}>Engagement by Post</h3>
          <p className={mutedCls}>Comparison of total views vs likes &amp; comments per article</p>
        </div>

        {postSeries.length === 0 ? (
          <div className="flex h-52 items-center justify-center text-xs text-slate-400">
            No posts available yet.
          </div>
        ) : (
          <div className="mt-3">
            <svg viewBox={`0 0 ${lineWidth} ${lineHeight}`} className="w-full h-auto overflow-visible">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + plotH - t * plotH;
                const tickVal = Math.round(t * yCeiling);
                return (
                  <g key={t}>
                    <line x1={padL} x2={lineWidth - padR} y1={y} y2={y} stroke={gridStroke} strokeWidth={1} />
                    <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill={axisLabelFill}>
                      {tickVal}
                    </text>
                  </g>
                );
              })}

              {postSeries.map((p, idx) => {
                const slotW = plotW / postSeries.length;
                const barW = Math.min(20, Math.max(10, slotW * 0.26));
                const centerX = padL + slotW * idx + slotW / 2;
                const viewsH = (p.views / yCeiling) * plotH;
                const engH = (p.engagement / yCeiling) * plotH;

                return (
                  <g key={p.id}>
                    <rect
                      x={centerX - barW - 2}
                      y={padT + plotH - viewsH}
                      width={barW}
                      height={Math.max(2, viewsH)}
                      rx={3}
                      fill="#10b981"
                    />
                    <rect
                      x={centerX + 2}
                      y={padT + plotH - engH}
                      width={barW}
                      height={Math.max(2, engH)}
                      rx={3}
                      fill="#f43f5e"
                    />
                    <text
                      x={centerX}
                      y={lineHeight - 10}
                      textAnchor="middle"
                      fontSize="9"
                      fill={axisLabelFill}
                    >
                      {p.shortTitle}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-2 flex items-center justify-center gap-5 text-[11px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#10b981]" />
                <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Views</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#f43f5e]" />
                <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Likes &amp; Comments</span>
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Chart 3: Category Distribution Donut */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className={titleCls}>Category Distribution</h3>
            <p className={mutedCls}>Breakdown by topic across your portfolio</p>
          </div>
          <select
            aria-label="Category distribution metric"
            value={donutMetric}
            onChange={(e) => setDonutMetric(e.target.value as 'views' | 'posts' | 'projects')}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none ${
              isLight
                ? 'border-[#e6d5d8] bg-[#fdf6f0] text-[#1f1d24]'
                : 'border-white/15 bg-[#071133] text-slate-200'
            }`}
          >
            <option value="views">Blog Views</option>
            <option value="posts">Blog Posts</option>
            <option value="projects">Projects</option>
          </select>
        </div>

        <div className="mt-4 flex flex-col items-center justify-center">
          {donutSlices.total === 0 ? (
            <div className="flex h-44 items-center justify-center text-xs text-slate-400">
              No category data yet.
            </div>
          ) : (
            <>
              <div className="relative h-44 w-44">
                <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                  {donutSlices.slices.map((slice) => {
                    const dashLen = slice.pct * donutCircumference;
                    const dashOffset = -slice.startPct * donutCircumference;
                    return (
                      <circle
                        key={slice.label}
                        cx="80"
                        cy="80"
                        r={donutRadius}
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="24"
                        strokeDasharray={`${dashLen} ${donutCircumference}`}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className={`text-xl font-extrabold tabular-nums ${
                      isLight ? 'text-[#1f1d24]' : 'text-white'
                    }`}
                  >
                    {donutSlices.total.toLocaleString()}
                  </span>
                  <span className={mutedCls}>
                    {donutMetric === 'views' ? 'Views' : donutMetric === 'posts' ? 'Posts' : 'Projects'}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px]">
                {donutSlices.slices.map((slice) => (
                  <span key={slice.label} className="inline-flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>
                      {slice.label} ({slice.value})
                    </span>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Chart 4: Content Uploads (Published vs Draft) */}
      <div className={cardCls}>
        <div>
          <h3 className={titleCls}>Content Uploads &amp; Visibility</h3>
          <p className={mutedCls}>Published vs Draft items across portfolio sections</p>
        </div>

        <div className="mt-3">
          <svg viewBox={`0 0 ${lineWidth} ${lineHeight}`} className="w-full h-auto overflow-visible">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH - t * plotH;
              const tickVal = Math.round(t * sectionCeiling);
              return (
                <g key={t}>
                  <line x1={padL} x2={lineWidth - padR} y1={y} y2={y} stroke={gridStroke} strokeWidth={1} />
                  <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill={axisLabelFill}>
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {contentStatusGroups.map((group, idx) => {
              const slotW = plotW / contentStatusGroups.length;
              const barW = Math.min(24, slotW * 0.28);
              const centerX = padL + slotW * idx + slotW / 2;
              const pubH = (group.published / sectionCeiling) * plotH;
              const draftH = (group.draft / sectionCeiling) * plotH;

              return (
                <g key={group.label}>
                  <rect
                    x={group.draft > 0 ? centerX - barW - 2 : centerX - barW / 2}
                    y={padT + plotH - pubH}
                    width={barW}
                    height={Math.max(2, pubH)}
                    rx={3}
                    fill="#10b981"
                  />
                  {group.draft > 0 && (
                    <rect
                      x={centerX + 2}
                      y={padT + plotH - draftH}
                      width={barW}
                      height={Math.max(2, draftH)}
                      rx={3}
                      fill="#f59e0b"
                    />
                  )}
                  <text
                    x={centerX}
                    y={lineHeight - 10}
                    textAnchor="middle"
                    fontSize="10"
                    fill={axisLabelFill}
                  >
                    {group.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="mt-2 flex items-center justify-center gap-5 text-[11px]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#10b981]" />
              <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Published</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#f59e0b]" />
              <span className={isLight ? 'text-[#4e4650]' : 'text-slate-300'}>Draft</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
