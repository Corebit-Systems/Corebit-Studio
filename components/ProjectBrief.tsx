'use client';

import { useState, useRef } from 'react';
import { ClipboardList, ChevronDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { studioContact } from '@/content/studioContact';
import { getStudioBrief } from '@/content/studioBrief';
import { contactMessageLimit } from './contactDraft';

const inputClass = 'w-full min-h-12 rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-base text-white focus:outline-none focus:border-emerald-400';
const controlClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed';
const primaryClass = controlClass + ' border-emerald-500/30 bg-emerald-500/15 text-emerald-200';
function safeSite(value: string) {
  if (!value.trim()) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(value.trim()) ? value.trim() : 'https://' + value.trim());
    return /^https?:$/.test(url.protocol) && !url.username && !url.password && url.hostname.includes('.') ? url.href : null;
  } catch { return null; }
}

export default function ProjectBrief({ locale, contextLines, onComplete }: { locale: string; contextLines: string[]; onComplete: (summary: string) => void }) {
  const t = getStudioBrief(locale);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [niche, setNiche] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [site, setSite] = useState('');
  const [notes, setNotes] = useState('');
  const [shareConsent, setShareConsent] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const valid = [!!niche, features.length > 0, languages.length > 0, safeSite(site) !== null, true][step];
  const summary = [
    t.summary, `${t.sectionLabels[0]}: ${niche}`, `${t.sectionLabels[1]}: ${features.join(', ')}`,
    `${t.sectionLabels[2]}: ${languages.join(', ')}`, safeSite(site) ? `${t.sectionLabels[3]}: ${safeSite(site)}` : '',
    notes.trim() ? `${t.sectionLabels[4]}: ${notes.trim().replace(/[<>]/g, '')}` : ''
  ].filter(Boolean).join('\n').slice(0, contactMessageLimit);
  // Keep the contact form's already validated context in the WhatsApp brief.
  // The email/form path carries this context separately, so its message stays unchanged.
  const shareSummary = [summary, contextLines.join('\n')].filter(Boolean).join('\n\n');
  const changeStep = (next: number) => { setStep(next); requestAnimationFrame(() => panelRef.current?.focus()); };
  function toggle(value: string, current: string[], update: (values: string[]) => void) {
    update(current.includes(value) ? current.filter(x => x !== value) : [...current, value]);
  }
  return (
    <div className="relative z-10 mb-6 rounded-xl border border-white/10 bg-white/[0.02]" data-project-brief>
      <button ref={buttonRef} type="button" aria-expanded={open} aria-controls="project-brief-panel" onClick={() => setOpen(!open)} className="flex w-full min-h-12 items-center justify-between gap-3 px-3 py-3 text-left text-sm font-semibold text-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400">
        <span className="flex items-center gap-2"><ClipboardList aria-hidden="true" size={18} className="shrink-0" />{t.title}</span>
        <ChevronDown aria-hidden="true" size={18} className={open ? 'rotate-180 shrink-0' : 'shrink-0'} />
      </button>
      {open && (
        <div id="project-brief-panel" ref={panelRef} tabIndex={-1} className="space-y-4 px-3 pb-4 outline-none">
          <p className="text-xs leading-relaxed text-neutral-300">{t.intro}</p>
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true"><div className="h-full bg-emerald-400" style={{ width: `${(step + 1) * 20}%` }} /></div>
            <p className="text-xs text-neutral-300" aria-live="polite">{t.step.replace('{step}', String(step + 1))}</p>
          </div>
          {step === 0 && (
            <label className="block space-y-2 text-sm font-medium text-neutral-200">
              {t.niche}
              <select value={niche} onChange={e => setNiche(e.target.value)} className={inputClass} data-brief-niche>
                <option value="">{t.choose}</option>
                {t.niches.map(x => <option key={x} value={x} className="bg-neutral-900">{x}</option>)}
              </select>
            </label>
          )}
          {(step === 1 || step === 2) && (
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium text-neutral-200">{step === 1 ? t.functionality : t.languages}</legend>
              {(step === 1 ? t.features : t.languageOptions).map((x,i) => {
                const values = step === 1 ? features : languages;
                const setValues = step === 1 ? setFeatures : setLanguages;
                return <label key={x} className="flex min-h-11 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm text-neutral-200"><input type="checkbox" checked={values.includes(x)} onChange={() => toggle(x, values, setValues)} className="h-5 w-5 shrink-0 accent-emerald-400" data-brief-choice={i} />{x}</label>;
              })}
            </fieldset>
          )}
          {step === 3 && (
            <div className="grid gap-3">
              <label className="block space-y-2 text-sm font-medium text-neutral-200">{t.existing}<input type="text" inputMode="url" maxLength={160} value={site} onChange={e=>setSite(e.target.value)} placeholder={t.existingHint} className={inputClass} aria-invalid={!valid || undefined} aria-describedby={!valid ? 'brief-site-error' : undefined} data-brief-site /></label>
              {!valid && <p id="brief-site-error" role="alert" className="text-xs text-red-300">{t.invalidSite}</p>}
              <label className="block space-y-2 text-sm font-medium text-neutral-200">{t.notes}<textarea maxLength={180} rows={3} value={notes} onChange={e=>setNotes(e.target.value)} className={inputClass} data-brief-notes /></label>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-3 text-sm text-neutral-300">
              <p>{t.review}</p>
              <p className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-black/20 p-3 text-xs leading-relaxed" data-brief-summary>{shareSummary}</p>
              <button type="button" onClick={() => { onComplete(summary); setOpen(false); }} className={primaryClass+' w-full'} data-brief-complete>{t.form}</button>
              <p className="text-xs">{t.whatsappNotice}</p>
              <label className="flex items-start gap-2 text-xs leading-relaxed"><input type="checkbox" checked={shareConsent} onChange={e=>setShareConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-emerald-400" data-brief-consent /><span>{t.consent} <a href={`/${locale}/privacy-policy`} target="_blank" rel="noopener noreferrer" className="underline text-emerald-300">{t.privacy}</a>.</span></label>
              {shareConsent ? <a data-brief-whatsapp href={`${studioContact.whatsappUrl}?text=${encodeURIComponent(shareSummary)}`} target="_blank" rel="noopener noreferrer" data-whatsapp-source="contact_form" className={primaryClass+' w-full'}>{t.whatsapp}</a> : <button disabled type="button" className={controlClass+' w-full'}>{t.whatsapp}</button>}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            {step > 0 ? <button type="button" className={controlClass} onClick={() => changeStep(step - 1)} data-brief-back><ArrowLeft aria-hidden="true" size={16}/>{t.back}</button> : <button type="button" className={controlClass} onClick={() => {setOpen(false); buttonRef.current?.focus();}}>{t.close}</button>}
            {step < 4 && <button type="button" className={primaryClass} onClick={() => changeStep(step + 1)} disabled={!valid} data-brief-next>{t.next}<ArrowRight aria-hidden="true" size={16}/></button>}
          </div>
        </div>
      )}
    </div>
  );
}
