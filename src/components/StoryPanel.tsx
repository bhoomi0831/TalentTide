import { AlertTriangle, BookOpen, CheckCircle2, Compass, Lightbulb, Target } from 'lucide-react';
import { StoryData } from '../types/hr';

interface StoryPanelProps {
  story: StoryData;
}

export function StoryPanel({ story }: StoryPanelProps) {
  return (
    <section aria-label="HR Attrition Story Desk" className="ocean-glass p-5 sm:p-6 lg:p-7 space-y-5">
      {/* Headline */}
      <div className="pb-4 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0284c7] dark:text-[#4cc9f0] mb-1.5">
          <BookOpen className="w-4 h-4" />
          <span>Headline Finding</span>
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0b1e2d] dark:text-white leading-snug text-balance">
          {story.headline}
        </h2>
      </div>

      {/* Context (Sky) & Insight (Sunset Coral/Amber) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Context - Sky */}
        <div className="lg:col-span-5 rounded-2xl border border-[#4cc9f0]/40 bg-[#4cc9f0]/10 p-4 sm:p-5 transition-all duration-200 hover:shadow-[0_0_24px_-10px_rgba(76,201,240,0.45)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0369a1] dark:text-[#4cc9f0] mb-2">
            <Compass className="w-4 h-4 shrink-0" />
            <span>Context</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed tabular-nums">
            {story.context}
          </p>
          {story.isSmallGroup && (
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#92400e] dark:text-[#ffc94d] bg-[#ffc94d]/20 border border-[#ffc94d]/45 px-2.5 py-1 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Small group (&lt; 30 employees): treat with care</span>
            </div>
          )}
        </div>

        {/* Insight - Coral/Sunflower */}
        <div className="lg:col-span-7 rounded-2xl border border-[#ff6b6b]/40 bg-[#ff6b6b]/10 p-4 sm:p-5 transition-all duration-200 hover:shadow-[0_0_24px_-10px_rgba(255,107,107,0.4)]">
          <div className="flex items-center gap-2 text-sm font-bold text-[#be123c] dark:text-[#ff6b6b] mb-2.5">
            <Lightbulb className="w-4 h-4 shrink-0" />
            <span>Insight</span>
          </div>
          <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed tabular-nums">
            {story.insights.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#ff6b6b] shrink-0" />
                <span>{line}</span>
              </li>
            ))}
            <li className="flex items-start gap-2 pt-2 border-t border-[#ff6b6b]/25 font-medium text-[#0b1e2d] dark:text-white">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#ffc94d] shrink-0" />
              <span>{story.strongPerformerLine}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Recommended Actions (Mint) */}
      <div className="rounded-2xl border border-[#2ee6a8]/40 bg-[#2ee6a8]/10 p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-[#047857] dark:text-[#2ee6a8] mb-3.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Recommended Actions (What to do first)</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {story.actions.map((action, index) => (
            <div
              key={action.id}
              className="flex flex-col justify-between rounded-xl border border-[#2ee6a8]/35 bg-white/85 dark:bg-[#0b1e2d]/75 p-4 transition-all duration-200 hover:border-[#2ee6a8]/70"
            >
              <div>
                <div className="text-xs font-semibold text-[#047857] dark:text-[#2ee6a8] mb-1.5">
                  0{index + 1}. {action.category}
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#0b1e2d] dark:text-white leading-snug">
                  {action.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {action.description}
                </p>
              </div>

              <div className="mt-3.5 pt-3 border-t border-slate-200/80 dark:border-white/10">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#047857] dark:text-[#2ee6a8] mb-1">
                  <Target className="w-3.5 h-3.5 shrink-0" />
                  <span>Success measure</span>
                </div>
                <p className="text-xs font-medium text-[#0b1e2d] dark:text-slate-100 leading-relaxed tabular-nums">
                  {action.successMeasure}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footnote */}
      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
        {story.footnote}
      </p>
    </section>
  );
}
