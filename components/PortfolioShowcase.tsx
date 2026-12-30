import { ArrowRight, CalendarClock, Check, Coffee, LayoutGrid, Sparkles } from 'lucide-react';
import BentoCard from './BentoCard';
import Image from 'next/image';
import Link from 'next/link';
import motionStyles from './PortfolioMotion.module.css';
import PortfolioGallery from './PortfolioGallery';
import ScrollAnimate from './ScrollAnimate';
import { interfaceCopy } from '@/i18n/interfaceCopy';
import type { Locale } from '@/i18n/getDictionary';
import { projectWorkflowAnchor, type ProjectReferenceId } from './projectReference';

export interface PortfolioShowcaseDict {
  title: string;
  subtitle: string;
  items: Record<ProjectReferenceId, { title: string; desc: string }>;
}

const projects = ['polako', 'cupertino-roast', 'shift-drive', 'umami-bistro', 'aura-wellness'] as const;
const sceneArtwork = { polako: 'polako', 'cupertino-roast': 'cupertino', 'shift-drive': 'shift', 'umami-bistro': 'umami', 'aura-wellness': 'aura' } as const;
const slots = ['10:00', '11:30', '14:00', '15:30'];
const panel = 'flex min-w-0 flex-col justify-center rounded-xl border border-white/10 bg-[#0a100f] p-3 shadow-[0_12px_26px_rgba(0,0,0,.35)]';
const active = 'border-emerald-300/55 bg-emerald-400/20 text-emerald-200 group-hover:bg-emerald-400/30';

function ProjectPreview({ project, locale }: { project: ProjectReferenceId; locale: Locale }) {
  const { espresso, cappuccino, latte } = interfaceCopy(locale);
  const drinks = [espresso, cappuccino, latte];
  switch (project) {
    case 'polako':
      return <Image src="/portfolio-scenes/polako.webp" alt="" width={1440} height={900} unoptimized className="h-full w-auto max-w-full rounded-lg border border-white/15 object-contain shadow-2xl" />;

    case 'cupertino-roast':
      return (
        <div className={`${panel} w-full max-w-[18rem] gap-1.5`}>
          {drinks.map((drink, index) => (
            <div key={drink} className={`flex min-h-7 items-center gap-2 rounded-md border px-2 text-[10px] font-medium transition-colors sm:text-xs ${index === 1 ? active : 'border-white/10 bg-white/[0.03] text-neutral-200'}`}>
              <Coffee size={13} className="shrink-0" /> {drink}
              {index === 1 && <Check size={12} className="ml-auto shrink-0" />}
            </div>
          ))}
        </div>
      );
    case 'shift-drive':
      return (
        <div className={`${panel} w-full max-w-[18rem] gap-2.5`}>
          <CalendarClock size={18} className="text-emerald-300" />
          <div className="grid grid-cols-2 gap-1.5">
            {slots.map((slot, index) => (
              <span key={slot} className={`rounded-md border py-1.5 text-center text-[10px] font-semibold tabular-nums transition-colors sm:text-xs ${index === 2 ? active : 'border-white/10 bg-white/[0.03] text-neutral-300'}`}>
                {slot}
              </span>
            ))}
          </div>
        </div>
      );
    case 'umami-bistro':
      return (
        <div className={`${panel} w-full max-w-[18rem] gap-2`}>
          <LayoutGrid size={18} className="text-emerald-300" />
          <div className="grid grid-cols-3 items-center justify-items-center gap-x-3 gap-y-2 rounded-md border border-dashed border-emerald-300/20 p-2">
            {Array.from({ length: 6 }, (_, index) => (
              <span key={index} className={`h-5 w-7 rounded-[.35rem] border transition-colors sm:w-9 ${index === 4 ? active : 'border-white/15 bg-white/[0.04]'}`}>
                {index === 4 && <Check size={12} className="mx-auto mt-[3px]" />}
              </span>
            ))}
          </div>
        </div>
      );
    case 'aura-wellness':
      return (
        <div className={`${panel} w-full max-w-[18rem] gap-3`}>
          <Sparkles size={18} className="text-emerald-300" />
          <div className="flex items-center">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-emerald-300/55 bg-emerald-400/20 text-emerald-200"><Check size={13} /></span>
            <span className="h-px flex-1 bg-emerald-400/45" />
            <span className="h-6 w-6 shrink-0 rounded-full border border-emerald-300/70 bg-emerald-400/35 shadow-[0_0_18px_rgba(52,211,153,.24)]" />
            <span className="h-px flex-1 bg-white/15" />
            <span className="h-6 w-6 shrink-0 rounded-full border border-white/20 bg-white/5" />
          </div>
          <div className="h-1.5 w-3/4 rounded-full bg-white/10" />
        </div>
      );
  }
}

export default function PortfolioShowcase({ dict, locale, linkLabel }: { dict: PortfolioShowcaseDict; locale: Locale; linkLabel: string }) {
  return (
    <section id="portfolio" aria-labelledby="portfolio-title" className="flex scroll-mt-28 flex-col gap-8 sm:gap-12">
      <div className="flex flex-col gap-3 px-2 text-center sm:gap-4">
        <h2 id="portfolio-title" className="text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">{dict.title}</h2>
        <p className="text-base text-neutral-400 sm:text-xl">{dict.subtitle}</p>
        <PortfolioGallery locale={locale} projects={projects.map(id => ({ id, ...dict.items[id] }))} />
      </div>
      <ScrollAnimate mobileVisual>
      <Link href={`/${locale}/portfolio/polako#${projectWorkflowAnchor}`} aria-label={`${dict.items.polako.title} · ${linkLabel}`} className="group relative grid overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02] hover:border-emerald-400/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400 sm:rounded-3xl lg:grid-cols-[.75fr_1.25fr]">
        <div className="flex flex-col justify-center gap-3 p-6 sm:p-9">
          <span className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-300">POLAKO</span>
          <h3 className="text-2xl font-semibold text-white sm:text-3xl">{dict.items.polako.title}</h3>
          <p className="text-sm leading-relaxed text-neutral-300 sm:text-base">{dict.items.polako.desc}</p>
          <span className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">{linkLabel}<ArrowRight aria-hidden="true" size={17} className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" /></span>
        </div>
        <div className={`${motionStyles.projectVisual} min-h-[15rem] sm:min-h-[23rem] lg:min-h-[26rem]`} aria-hidden="true">
          <div className={motionStyles.polakoStage} data-mobile-motion-art>
            <div className={motionStyles.desktopFrame}>
              <div className={motionStyles.browserBar}><span /><span /><span /></div>
              <Image src="/portfolio-scenes/polako.webp" alt="" width={1440} height={900} unoptimized />
            </div>
            <div className={motionStyles.mobileFrame}><Image src="/portfolio-scenes/polako-mobile.webp" alt="" width={430} height={920} unoptimized /></div>
          </div>
        </div>
      </Link>
      </ScrollAnimate>
      <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-6">
        {projects.filter(project => project !== 'polako').map((project, index) => (
          <ScrollAnimate key={project} mobileVisual>
          <BentoCard
            href={`/${locale}/portfolio/${project}#${projectWorkflowAnchor}`}
            title={dict.items[project].title}
            description={dict.items[project].desc}
            linkLabel={linkLabel}
            visual={
              <div className={motionStyles.projectVisual}>
                <Image src={`/portfolio-scenes/${sceneArtwork[project]}.webp`} alt="" fill sizes="(min-width: 640px) 560px, 100vw" className={motionStyles.sceneImage} unoptimized />
                <div className={motionStyles.sceneShade} />
                <div className={motionStyles.demoLayer} data-mobile-motion-art><ProjectPreview project={project} locale={locale} /></div>
              </div>
            }
            delay={0.07 * index}
          />
          </ScrollAnimate>
        ))}
      </div>
    </section>
  );
}
