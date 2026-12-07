export type HuntClueLayout = 'sources' | 'record' | 'dialogue' | 'screen' | 'poster' | 'editor' | 'story';
type CluePanel = { label?: string; text: string };
export type HuntClue = { layout: HuntClueLayout; panels: CluePanel[] };

const sourceLabel = /\b((?:Note|Message|Source|Draft|Panel|Version|Text|Clip) [AB])\s*:\s*/gi;
const researchLabel = /\b(Scope|Selected|Record|Prediction)\s*:\s*/g;

function labeledPanels(message: string, pattern: RegExp): CluePanel[] | undefined {
 const matches = [...message.matchAll(pattern)];
 if (matches.length < 2) return;
 const panels = matches.map((match, index) => ({
  label: match[1],
  text: message.slice(match.index + match[0].length, matches[index + 1]?.index).trim(),
 }));
 if (panels.some(panel => !panel.text)) return;
 const introduction = message.slice(0, matches[0].index).trim();
 return introduction ? [{text:introduction}, ...panels] : panels;
}

// Keep text and punctuation verbatim, including punctuation which is scored.
export function pictureHuntClue(title: string, message: string): HuntClue {
 const sources = labeledPanels(message, sourceLabel);
 if (sources) return {layout:'sources', panels:sources};
 const record = labeledPanels(message, researchLabel);
 if (record) return {layout:'record', panels:record};

 const whole = `${title}. ${message}`;
 const versions = message.split(/\s+(?=(?:In the (?:film|clip|written version|story)|The (?:film|written version))\b)/i);
 if (versions.length > 1 && /\b(?:adaptation|film|clip)\b/i.test(whole) && /\b(?:written|passage|story|book)\b/i.test(whole)) {
  return {layout:'sources', panels:versions.map(text=>({text}))};
 }
 const sentences = !/\b(?:[ap]\.m\.|[A-Z]\.)|\d\.\d/u.test(message)
  ? message.split(/(?<=[.!?])\s+(?=[“‘"A-Z])/u)
  : [message];
 const quotes = [...message.matchAll(/“[^”]+”|‘[^’]+’|"[^"]+"/g)];
 if (quotes.length > 1) {
  const panels: CluePanel[] = [];
  let cursor = 0;
  for (const quote of quotes) {
   const lead = message.slice(cursor, quote.index).trim();
   if (lead) panels.push({text:lead});
   panels.push({text:quote[0]});
   cursor = quote.index + quote[0].length;
  }
  if (message.slice(cursor).trim()) panels.push({text:message.slice(cursor).trim()});
  return {layout:'dialogue', panels};
 }
 const layout = /_{2,}|\b(?:examine|proposed line|definition draft)\s*:/i.test(whole)
  ? 'editor'
  : /\b(?:screen|broadcast|clip|film|camera|video|recorded|footage|shot)\b/i.test(whole)
   ? 'screen'
   : /\b(?:poster|sign|notice|display|billboard)\b/i.test(title)
    ? 'poster'
    : /\b(?:speaker|listener|interview|said|dialogue|asks?|tells?)\b/i.test(whole) || quotes.length
     ? 'dialogue'
     : 'story';
 return {layout, panels:sentences.map(text=>({text}))};
}
