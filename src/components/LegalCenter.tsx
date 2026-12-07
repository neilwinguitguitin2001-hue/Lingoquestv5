import React,{useEffect,useRef,useState} from 'react';
import {legalDocuments,NOTICE_VERSION,privacyChanges,studentPrivacySummary,type LegalDocument} from '../data/legalNotices';
import {privateRequest} from '../services/privacyService';

export function LegalLinks(){return <nav aria-label="Privacy and terms" className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm py-3"><a className="underline underline-offset-4 hover:text-sky-400" href="#legal/privacy">Privacy Notice</a><a className="underline underline-offset-4 hover:text-sky-400" href="#legal/ai">AI Transparency</a><a className="underline underline-offset-4 hover:text-sky-400" href="#legal/terms">Terms of Use</a></nav>}
export function RegistrationNotices({terms, privacy, onTerms, onPrivacy}: {
  terms: boolean;
  privacy: boolean;
  onTerms: (value: boolean) => void;
  onPrivacy: (value: boolean) => void;
}) {
  return (
    <fieldset className="lq-reg-group lq-reg-review">
      <legend>Review and acknowledge</legend>
      <p>Read the <a href="#legal/terms">Terms of Use</a>, <a href="#legal/privacy">Privacy Notice</a>, and <a href="#legal/ai">AI Transparency Notice</a> before submitting.</p>
      <label className="lq-reg-check">
        <input type="checkbox" checked={terms} onChange={event => onTerms(event.target.checked)} />
        <span>I agree to the Terms of Use.</span>
      </label>
      <label className="lq-reg-check">
        <input type="checkbox" checked={privacy} onChange={event => onPrivacy(event.target.checked)} />
        <span>I have read the Privacy Notice.</span>
      </label>
      <details className="lq-reg-hint">
        <summary className="cursor-pointer font-semibold text-sky-200">How LingoQuest handles student information</summary>
        <ul className="mt-2 list-disc space-y-1 ps-5">
          <li>Classmates cannot see individual results. Assigned teachers may view records needed for instruction. The optional alias leaderboard is off by default.</li>
          <li>External AI checking sends the selected draft to Groq. You can use local checking instead.</li>
          <li>Research participation requires separate consent. Minors need parent or guardian consent and student assent. Declining or withdrawing has no effect on grades or your relationship with the school.</li>
        </ul>
      </details>
    </fieldset>
  );
}

export function LegalCenter({user}:{user?:{id:string;role:string;status:string}|null}){
 const [doc,setDoc]=useState<LegalDocument|null>(null),[welcome,setWelcome]=useState(false),[read,setRead]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),opener=useRef<HTMLElement|null>(null); const viewer=useRef(user?.id);viewer.current=user?.id;
 useEffect(()=>{const sync=()=>{const k=window.location.hash.replace('#legal/','');setDoc(Object.prototype.hasOwnProperty.call(legalDocuments,k)?k as LegalDocument:null)};sync();window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
 useEffect(()=>{setWelcome(false);setRead(false);setError('');if(!user || (user.status!=='approved' && user.status!=='pending'))return;let active=true;privateRequest<{acknowledged:boolean}>({action:'noticeStatus',version:NOTICE_VERSION},user.id).then(r=>{if(active)setWelcome(!r.acknowledged)}).catch(()=>{});return()=>{active=false}},[user?.id,user?.status]);
 const open=!!doc||welcome;
 useEffect(()=>{const d=dialog.current;if(!d)return;if(open&&!d.open){opener.current=document.activeElement as HTMLElement;d.showModal()}else if(!open&&d.open){d.close();opener.current?.focus()}},[open]);
 useEffect(()=>{if(dialog.current)dialog.current.scrollTop=0},[doc,welcome]);
 const close=()=>{if(doc){history.replaceState(null,'',location.pathname+location.search);setDoc(null)}else setWelcome(false)};
 const save=async()=>{if(!user||!read||busy)return;const id=user.id;setBusy(true);setError('');try{await privateRequest({action:'acknowledgeNotice',version:NOTICE_VERSION,termsAccepted:false},id);if(viewer.current===id)setWelcome(false)}catch{if(viewer.current===id)setError('Your acknowledgement could not be saved. You can review later without losing learning access.')}finally{setBusy(false)}};
 const content=doc?legalDocuments[doc]:null;
 return (
   <dialog
     ref={dialog}
     lang="en"
     onCancel={event => { event.preventDefault(); close(); }}
     aria-labelledby="legal-title"
     className="m-auto max-h-[90dvh] w-[min(94vw,900px)] rounded-2xl border-2 border-[#123B63] bg-[#FAF7F2] p-0 text-slate-800 shadow-2xl backdrop:bg-slate-950/60 sm:rounded-3xl"
   >
     <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-sky-700 bg-[#07192F] px-4 py-3 text-white sm:px-7 sm:py-4">
       <div className="min-w-0">
         <p className="text-xs font-semibold text-sky-200">LingoQuest · Privacy &amp; Help</p>
         <h2 id="legal-title" className="mt-1 font-display text-xl font-bold leading-tight sm:text-2xl">
           {content?.title || 'Your learning. Your privacy. Your choices.'}
         </h2>
       </div>
       <button type="button" autoFocus onClick={close}
         className="min-h-11 shrink-0 rounded-lg border border-sky-500 px-3 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200">
         {content ? 'Close notice' : 'Review later'}
       </button>
     </header>

     <div className="mx-auto max-w-[75ch] space-y-6 px-4 py-6 text-base leading-[1.75] sm:px-8 sm:py-8">
       <p className="text-xs font-semibold leading-relaxed text-slate-600">
         Updated 1 December 2026 · {NOTICE_VERSION} · Institutional review draft
       </p>

       {content ? (
         <>
           <p className="text-pretty text-slate-700">{content.intro}</p>
           <aside className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
             <p><strong>UREB approved the study.</strong> For research participation, use the approved information and consent or assent forms from the study coordinator.</p>
             <p>Institutional responsibility, official privacy and research contacts, lawful processing grounds, and retention and disposal periods still require confirmation.</p>
           </aside>

           <nav aria-label="On this page" className="rounded-xl border border-sky-200 bg-sky-50/70 p-4">
             <h3 className="mb-2 text-sm font-bold text-[#123B63]">On this page</h3>
             <ul className="grid gap-x-6 gap-y-2 text-sm leading-relaxed sm:grid-cols-2">
               {content.sections.map((section, index) => {
                 const target = `section-${doc}-${index}`;
                 return (
                   <li key={section.title}>
                     <a
                       className="inline-block text-sky-900 underline underline-offset-4 hover:text-sky-700"
                       href={`#${target}`}
                       onClick={event => {
                         event.preventDefault();
                         const heading = document.getElementById(target);
                         heading?.focus({ preventScroll: true });
                         heading?.scrollIntoView({ block: 'start' });
                       }}
                     >
                       {section.title}
                     </a>
                   </li>
                 );
               })}
             </ul>
           </nav>

           {content.sections.map((section, index) => (
             <section key={section.title} className="space-y-3 border-t border-slate-200 pt-5">
               <h3
                 id={`section-${doc}-${index}`}
                 tabIndex={-1}
                 className="scroll-mt-32 font-display text-xl font-bold leading-snug text-[#123B63] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-sky-700"
               >
                 {section.title}
               </h3>
               {section.paragraphs.map(paragraph => (
                 <p key={paragraph} className="wrap-anywhere text-left lg:hyphens-auto lg:text-justify">{paragraph}</p>
               ))}
             </section>
           ))}

           {doc === 'ai' && (
             <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer"
               className="block text-sm font-semibold text-sky-900 underline underline-offset-4">
               Read Groq’s data-handling documentation (external website)
             </a>
           )}
           <LegalLinks />
         </>
       ) : (
         <>
           <section className="space-y-2">
             <h3 className="font-display text-xl font-bold leading-snug text-[#123B63]">What changed in the privacy notice</h3>
             <ul className="list-disc space-y-2 pl-5">{privacyChanges.map(change => <li key={change}>{change}</li>)}</ul>
           </section>
           {user?.role === 'student' && (
             <section className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-4">
               <h3 className="font-display text-lg font-bold leading-snug text-[#123B63]">Student and parent summary</h3>
               <ul className="list-disc space-y-2 pl-5">{studentPrivacySummary.map(item => <li key={item}>{item}</li>)}</ul>
             </section>
           )}
           <p>Open the full notice to see what applies to your role. Research participation and optional features have separate choices.</p>
           <LegalLinks />
           <label className="flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-relaxed sm:text-base">
             <input type="checkbox" checked={read} onChange={event => setRead(event.target.checked)} className="mt-1.5 shrink-0" />
             <span>I have read this privacy summary. This is an acknowledgement, not research consent, AI permission or automatic leaderboard opt-in.</span>
           </label>
           {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
           <button type="button" onClick={() => void save()} disabled={!read || busy}
             className="min-h-11 rounded-xl bg-[#007FAF] px-5 py-3 font-bold text-white disabled:opacity-50">
             {busy ? 'Saving…' : 'Save acknowledgement'}
           </button>
           <p className="text-sm leading-relaxed text-slate-600">The notice version and acknowledgement time are saved to your account. You can choose Review later and continue learning.</p>
         </>
       )}
     </div>
   </dialog>
 );
}
