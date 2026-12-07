import React, { useEffect, useState } from 'react';
import { Award, Download, Eye, FileText, GraduationCap, Target, X } from 'lucide-react';
import { TrainingCourseItem } from '../data/resumeData';
import { usePortfolio } from '../context/PortfolioContext';

function isPdfAsset(url: string, fileName?: string): boolean {
  const cleanUrl = url.trim().toLowerCase().split('?')[0];
  const cleanFile = (fileName || '').trim().toLowerCase();
  return cleanUrl.endsWith('.pdf') || cleanFile.endsWith('.pdf');
}

export function AboutSection() {
  const { publicContent } = usePortfolio();
  const { settings, educationItems, trainingCourses } = publicContent;
  const [selectedCourse, setSelectedCourse] = useState<TrainingCourseItem | null>(null);

  const showEducation = settings.showEducationSection !== false && educationItems.length > 0;
  const showTraining = settings.showTrainingSection !== false && trainingCourses.length > 0;
  const showRightCard = showEducation || showTraining;

  useEffect(() => {
    if (!selectedCourse) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCourse(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCourse]);

  return (
    <section
      id="about"
      className="border-t border-white/10 bg-[#071133] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Narrative Bio & Goal */}
          <div className={showRightCard ? 'lg:col-span-7' : 'lg:col-span-12'}>
            <p className="text-sm font-semibold tracking-wide text-sky-400">
              {settings.aboutEyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl text-balance">
              {settings.aboutTitle}
            </h2>

            <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-slate-300 sm:text-base">
              {settings.aboutParagraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="mt-6 rounded-2xl border border-sky-400/20 bg-[#0b1947]/80 p-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15">
                  <Target className="h-5 w-5 text-sky-400" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                    {settings.aboutGoalTitle}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-200 sm:text-[15px]">
                    {settings.aboutGoalText}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Unified Education & Training Courses Card */}
          {showRightCard && (
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/10 bg-[#0b1947]/80 p-5 sm:p-6">
                {/* Education Sub-section */}
                {showEducation && (
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/25 bg-sky-500/15">
                        <GraduationCap className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-bold text-white sm:text-lg">
                        {settings.aboutEducationTitle}
                      </h3>
                    </div>

                    <div className="mt-3.5 divide-y divide-white/10">
                      {educationItems.map((edu) => (
                        <div key={edu.id} className="py-3 first:pt-0 last:pb-0">
                          <div className="text-[11px] font-medium text-sky-300 tabular-nums">
                            {edu.period}
                          </div>
                          <h4 className="mt-0.5 text-sm font-semibold text-white sm:text-[15px]">
                            {edu.degree}
                          </h4>
                          <div className="mt-0.5 text-xs font-medium text-slate-200 sm:text-[13px]">
                            {edu.institution}
                          </div>
                          {edu.detail && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-400">
                              {edu.detail}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Training Courses Sub-section */}
                {showTraining && (
                  <div className={showEducation ? 'mt-4 border-t border-white/10 pt-4' : ''}>
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-500/15">
                        <Award className="h-4 w-4 text-violet-300" aria-hidden="true" />
                      </div>
                      <h3 className="text-base font-bold text-white sm:text-lg">
                        {settings.aboutTrainingTitle}
                      </h3>
                    </div>

                    <div className="mt-3 divide-y divide-white/10">
                      {trainingCourses.map((course) => (
                        <div
                          key={course.id}
                          className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <h4 className="text-xs font-semibold text-white sm:text-[13px]">
                              {course.title}
                            </h4>
                            <div className="text-[11px] font-medium text-sky-300">
                              {course.provider}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setSelectedCourse(course)}
                            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-sky-400/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition-colors hover:border-sky-300/60 hover:bg-sky-500/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 cursor-pointer"
                          >
                            <Eye className="h-3 w-3 text-sky-300" aria-hidden="true" />
                            <span>View Certificate</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Certificate Viewer & Direct Click-to-Download Modal */}
      {selectedCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedCourse(null)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0b1947] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <h3
                  id="certificate-modal-title"
                  className="text-base font-bold text-white sm:text-lg"
                >
                  {selectedCourse.title}
                </h3>
                <p className="text-xs font-medium text-sky-300">
                  Issued by {selectedCourse.provider}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href={selectedCourse.certificateImage}
                  download={selectedCourse.certificateFileName}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-400"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setSelectedCourse(null)}
                  aria-label="Close certificate viewer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              {isPdfAsset(selectedCourse.certificateImage, selectedCourse.certificateFileName) ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#071133] px-4 py-2.5 text-xs text-slate-300">
                    <span className="inline-flex items-center gap-2">
                      <FileText className="h-4 w-4 text-sky-400" aria-hidden="true" />
                      <span>{selectedCourse.certificateFileName || 'Certificate PDF'}</span>
                    </span>
                    <a
                      href={selectedCourse.certificateImage}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-sky-300 hover:text-white"
                    >
                      Open in New Tab
                    </a>
                  </div>
                  <iframe
                    src={selectedCourse.certificateImage}
                    title={`${selectedCourse.title} certificate PDF`}
                    className="h-[66vh] w-full rounded-xl border border-white/15 bg-[#071133]"
                  />
                </div>
              ) : (
                <a
                  href={selectedCourse.certificateImage}
                  download={selectedCourse.certificateFileName}
                  aria-label={`Download ${selectedCourse.title} certificate image`}
                  className="group relative block overflow-hidden rounded-xl border border-white/15 bg-[#071133] transition-all hover:border-sky-400/60"
                >
                  <img
                    src={selectedCourse.certificateImage}
                    alt={`${selectedCourse.title} certificate from ${selectedCourse.provider}`}
                    className="w-full object-contain"
                  />
                  <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-sky-300/40 bg-[#071133]/90 px-3 py-1.5 text-xs font-semibold text-sky-200 opacity-90 shadow-lg backdrop-blur-sm transition-opacity group-hover:opacity-100">
                    <Download className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                    <span>Click image to download</span>
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
