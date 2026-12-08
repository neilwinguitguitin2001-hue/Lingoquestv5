import type { DifficultyLevel, Module, QuizGameType, QuizQuestion } from '../../types/lingoquest';
import { completeClozeContext } from '../../utils/quizResponses';
import type { LearningTarget, ModuleTargets } from './tieredQuestions';
import { pictureSceneFor } from './pictureIllustrations';
import targets from './quizLearningTargets.json';
import printedDrafts from './quizAssessmentDrafts.json';
import { analogyQuizCases } from './analogyQuizCases';
import { analogyPictureHunt } from './analogyPictureHunt';
import { conditionalQuiz } from './conditionalQuiz';
import { modalQuiz } from './modalQuiz';
import { claimQuiz } from './claimQuiz';
import { evidenceQuiz } from './evidenceQuiz';
import { mediaLiteracyQuiz } from './mediaLiteracyQuiz';
import { viewingQuiz } from './viewingQuiz';
import { opinionQuiz } from './opinionQuiz';
import { readingPurposeQuiz } from './readingPurposeQuiz';
import { researchDefinitionsQuiz } from './researchDefinitionsQuiz';
import { informationSourcesQuiz } from './informationSourcesQuiz';
import { textFormatQuiz } from './textFormatQuiz';
import { speakingPracticeQuiz } from './speakingPracticeQuiz';
import { listeningQuiz } from './listeningQuiz';
import { readingEditorsQuiz } from './readingEditorsQuiz';
import { literatureQuiz } from './literatureQuiz';
import { curriculumApplicationQuiz } from './curriculumApplicationQuiz';
import { modalityAndCohesionQuiz } from './modalityAndCohesionQuiz';
import { stageVoiceQuiz } from './stageVoiceQuiz';
import { writingStructureQuiz } from './writingStructureQuiz';
import { contextVocabularyQuiz } from './contextVocabularyQuiz';
import { grammarPartsQuiz } from './grammarPartsQuiz';
import { sentencePracticeQuiz } from './sentencePracticeQuiz';
import { communicativeStyleQuiz } from './communicativeStyleQuiz';
import { voiceQuiz } from './voiceQuiz';
import { pastTenseQuiz } from './pastTenseQuiz';
import { quizApplications } from './quizApplications';
import extraDefinitions from './additionalQuizDefinitions.json';
import { visualVerbalHardQuiz, visualVerbalModerateQuiz } from './visualVerbalApplications';
import { visualVerbalQuiz } from './visualVerbalQuiz';
import type { DigitalBlock } from './digitalContent';
import type { TenseItem } from './pastTenseQuiz';

const byModule = new Map((targets as ModuleTargets[]).map(target => [target.moduleId, target]));
const modes: QuizGameType[] = ['analogyMaster', 'missingPiece', 'pictureHunt', 'crosswordGame', 'typeHunter'];
const levels: DifficultyLevel[] = ['easy', 'moderate', 'hard'];
const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').trim();
const generic = new Set('answer|answers|example|examples|following|correct|term|terms|word|words|sentence|sentences|things|something|information|ideas|writer|texts|text|meaning|types|materials|use|used|simple|solving|questions|what|when|where|why'.split('|'));

function expression(term: string) {
 const literal = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 return new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'giu');
}
function masked(quote: string, term: string) {
 return quote.replace(expression(term), '________');
}
function definition(quote: string, term: string) {
 const match = quote.match(/^(.+?) (?:is|are|means|refers to) (.+)$/i);
 if (!match) return undefined;
 if (normalize(match[1]).replace(/^(?:the|an?) /, '') !== normalize(term)) return undefined;
 const body = match[2].replace(/^(?:an?|the)\s+/i, '').replace(/[.…]+$/, '').trim();
 return body && masked(body, term) === body ? body : undefined;
}

type EditorialItem = {
 mode: QuizGameType;
 difficulty: DifficultyLevel;
 prompt: string;
 context?: string;
 answer: string;
 choices?: string[];
 explanation: string;
 page: number;
 evidence: string;
 clueGraphic?: DigitalBlock;
 choiceGraphics?: DigitalBlock[];
};

const authored: Record<string, EditorialItem[]> = {
 'g7-q1-m1': [
  {mode:'analogyMaster', difficulty:'moderate', prompt:'Which pair follows the same relationship and direction as title page : book?', choices:['greeting : letter','fish : sea','night : day','baby : infant'], answer:'greeting : letter', explanation:'A greeting is part of a letter, just as a title page is part of a book. Both pairs go from part to whole.', page:10, evidence:'greeting : letter :: title page : book'},
  {mode:'missingPiece', difficulty:'moderate', prompt:'Complete the analogy by keeping the cause → effect direction.', context:'cold : shiver :: hot : ________', choices:['sweat','shiver','cold','hot'], answer:'sweat', explanation:'Cold can cause shivering, while heat can cause sweating. The effect fills the last position.', page:10, evidence:'cold : shiver ::hot : sweat'},
  {mode:'pictureHunt', difficulty:'easy', prompt:'Choose the habitat that completes the location analogy.', context:'fish : sea :: lion : ________', choices:['forest','sea','letter','book'], answer:'forest', explanation:'Each first word names an animal, and its partner names the place it lives in the PDF example.', page:10, evidence:'fish : sea :: lion : forest'},
  {mode:'typeHunter', difficulty:'moderate', prompt:'Type the missing word in the second pair. Both pairs have nearly the same meaning.', context:'husband : spouse :: baby : ________', answer:'infant', explanation:'Baby and infant name the same stage of life, so the second pair matches the synonym relationship.', page:10, evidence:'husband : spouse :: baby : infant'},
  {mode:'crosswordGame', difficulty:'easy', prompt:'Solve this word clue: the emotion opposite to happy in the module’s night-and-day analogy.', answer:'sad', explanation:'Night contrasts with day and happy contrasts with sad.', page:10, evidence:'night : day :: happy : sad'},
 ],
 'g7-q3-m5': [
  {mode:'analogyMaster', difficulty:'moderate', prompt:'After identifying the main idea, what should you look for to support it?', choices:['Specific statements that provide details','A new topic for the paragraph','The longest sentence, regardless of topic','A repeated word on its own'], answer:'Specific statements that provide details', explanation:'Supporting evidence gives relevant details about the main idea.', page:10, evidence:'Identify the general idea and note the specific evidence used to support the general statement.'},
 ],
 'g7-q3-m7': [
  {mode:'analogyMaster', difficulty:'hard', prompt:'Which question asks who performs the action and therefore needs no auxiliary do?', choices:['Who owns this bag?','Who do you love most?','When do you finish high school?','Who do they call?'], answer:'Who owns this bag?', explanation:'Who is the subject of owns. In the other who-questions, who is the object.', page:10, evidence:'Who is the subject of the sentence'},
  {mode:'missingPiece', difficulty:'moderate', prompt:'Complete the question asking when an event happens.', context:'________ do you finish high school? — Next year.', choices:['When','Where','Who','Why'], answer:'When', explanation:'Next year is a time, and “when” asks for time.', page:9, evidence:'When do you finish high school?'},
  {mode:'pictureHunt', difficulty:'easy', prompt:'Which question word asks for the date of an event?', choices:['When','Where','Who','Why'], answer:'When', explanation:'The module’s “When do you finish high school?” asks when an event happens.', page:9, evidence:'When do you finish high school?'},
  {mode:'crosswordGame', difficulty:'easy', prompt:'Question word that asks which person owns the bag.', answer:'Who', explanation:'“Who” asks for a person. In this example the person is the subject.', page:10, evidence:'Who is the subject of the sentence'},
  {mode:'typeHunter', difficulty:'moderate', prompt:'Type the auxiliary verb used before “you” in the module’s question “Who ___ you love most?”', answer:'do', explanation:'The subject is “you” and the question asks for the object of “love,” so the question uses “do.”', page:10, evidence:'We use the auxiliary verb do.'},
 ],
 'g8-q2-m1': [
  ...visualVerbalQuiz.map(item => ({ ...item, mode: 'pictureHunt' as const })),
  ...visualVerbalQuiz.filter(item => item.clueGraphic && !item.choiceGraphics)
   .map(item => ({ ...item, mode: 'analogyMaster' as const })),

  {mode:'analogyMaster', difficulty:'hard', prompt:'Which statement can you verify using the module’s enrollment table?', context:'Section totals: Gumamela 50, Rose 45, Sampaguita 48.', choices:['Gumamela had the highest total.','Rose had the highest total.','Sampaguita and Rose had equal totals.','Every section had 50 students.'], answer:'Gumamela had the highest total.', explanation:'Compare section totals: 50 is greater than 48 and 45.', page:14, evidence:'Gumamela has the highest number of students (50), followed by section Sampaguita (48), and lastly, section Rose (45).'},
  {mode:'pictureHunt', difficulty:'moderate', prompt:'Which visual should you use to show the order of steps in school enrollment?', choices:['Flowchart','Concept map','Table','Infographic'], answer:'Flowchart', explanation:'The module’s flowchart shows the order: get the form, fill it out, and submit it.', page:16, evidence:'Flowchart is an illustration that shows a step-by-step process.'},
 ],
 'g9-q1-w5': [
  {mode:'analogyMaster', difficulty:'hard', prompt:'Which sentence uses the third conditional to imagine a different past?', choices:['If she had taken her medicine, she could have felt better.','If she takes her medicine, she could feel better.','She takes her medicine when she feels unwell.','She could feel better after taking her medicine.'], answer:'If she had taken her medicine, she could have felt better.', explanation:'The past condition is “had taken.” The imagined past result uses “could have” plus the past participle “felt.”', page:6, evidence:'If she had taken her medicine,'},
  {mode:'missingPiece', difficulty:'moderate', prompt:'Use the past perfect to complete the third conditional.', context:'If I ________ you last night, I would have reminded you to stay.', choices:['had phoned','phoned','have phoned','would phone'], answer:'had phoned', explanation:'The unreal past condition uses had plus the past participle, “phoned.”', page:6, evidence:'If I had phoned you last night,'},
 ],
 'g10-q1-m4': [
  {mode:'analogyMaster', difficulty:'hard', prompt:'Which contrast between books and film adaptations does the module describe?', choices:['A book can describe a scene in detail, while a film can show the scene.','Books always include moving pictures.','Films remove every detail from the written story.','A film and its written source always present every scene in the same way.'], answer:'A book can describe a scene in detail, while a film can show the scene.', explanation:'The discussion contrasts written detail with the view of scenes that a film provides.', page:12, evidence:'Books would give the story in details. from the characters until to the scene and ending.'},
 ],
};

// A word bank is scaffolding. Its order must not indicate the key.
function orderWordBank(context?: string) {
 if (!context) return context;
 const bank = /( (?:Use one (?:of these (?:labels|lesson terms|forms)|meaning|clue type|label):|Choose (?:from|one of these forms:|a clue word to type:|a (?:research term|label) from)|Enter (?:one of(?: these labels)?:|one (?:term|mode):|a (?:lesson )?term from)|Use the source label from|Select (?:the signal to enter from|one role:)|Name its main technique:) )([^\n]+ \/ [^\n]+)([.])$/i;
 return context.replace(bank, (_match, lead, values: string, period) =>
  lead + values.split(' / ').sort((a, b) => a.localeCompare(b, 'en')).join(' / ') + period);
}

function buildItem(module: Module, item: EditorialItem, key: string, target: string): QuizQuestion | undefined {
 const source = module.pdfLesson?.source;
 if (!source || !item.answer.trim() || item.page < 1 || item.page > source.pageCount) return undefined;
 const id = `${module.id}-revised-${key}-${item.mode}`;
 const choices = item.choices;
 if (choices && (new Set(choices.map(normalize)).size !== choices.length || !choices.includes(item.answer))) return undefined;
 let contextSentence = item.context;
 if (item.mode === 'missingPiece') contextSentence = completeClozeContext(item.context);
 if (item.mode === 'typeHunter' || item.mode === 'crosswordGame') contextSentence = orderWordBank(item.context);
 const question: QuizQuestion = {
  id, type: item.mode, difficulty: item.difficulty, prompt: item.prompt, contextSentence, sourceGraphic: item.clueGraphic,
  answer: item.answer, explanation: item.explanation, timeLimitSeconds: item.difficulty === 'hard' ? 90 : 60,
  learningTargetId: `${module.id}-${target}`, assessmentKey: id,
  source: {fileId: source.fileId, pdfSha256: source.sha256, page: item.page, quote: item.evidence,
   answerQuote: item.answer, sourceId: id, kind: key.startsWith('edited-') ? 'pdf-example-application' : 'pdf-concept-draft'},
 };
 if (item.mode === 'pictureHunt' && choices) {
  const scenes = choices.map(choice => pictureSceneFor(choice));
  const comparableArt = scenes.every(Boolean) && new Set(scenes).size === scenes.length;
  question.pictureOptions = choices.map((label, index) => ({
   id: `${id}-card-${index}`, sceneId: 'ancient_scroll', label, caption: '',
   ...(item.choiceGraphics?.[index] ? {sourceGraphic: item.choiceGraphics[index]} : {conceptVisual: { tokens: [label], variant: index % 3, textOnly: !comparableArt }}),
  }));
  question.answer = question.pictureOptions[choices.indexOf(item.answer)].id;
 } else {
  question.options = choices;
 }
 if (item.mode === 'crosswordGame') {
  if (!/^[a-z -]{2,32}$/i.test(item.answer)) return undefined;
  question.crosswordClue = {
   direction:'ACROSS', clueNumber:1, wordLength:item.answer.length, cluePrompt:question.contextSentence || item.prompt,
   letterGrid:Array.from(item.answer, (letter, index) => ({index, letter, isGiven:letter === ' ' || letter === '-'})),
  };
 }
 return question;
}

const reviewedApplications: Record<string, TenseItem[]> = {
 ...conditionalQuiz,
 ...claimQuiz,
 ...opinionQuiz,
 ...evidenceQuiz,
 ...mediaLiteracyQuiz,
 ...grammarPartsQuiz,
 ...sentencePracticeQuiz,
 ...researchDefinitionsQuiz,
 ...informationSourcesQuiz,
 ...textFormatQuiz,
 ...speakingPracticeQuiz,
 ...listeningQuiz,
 ...readingEditorsQuiz,
 ...literatureQuiz,
 ...curriculumApplicationQuiz,
 ...modalityAndCohesionQuiz,
 ...stageVoiceQuiz,
 ...writingStructureQuiz,
 ...communicativeStyleQuiz,
 'g7-q1-m2': viewingQuiz,
 'g7-q1-m10': readingPurposeQuiz,
 'g8-q1-m1': contextVocabularyQuiz,
 'g9-q1-w1': modalQuiz,
};

export function buildRevisedQuiz(module: Module): QuizQuestion[] {
 const source = module.pdfLesson?.source;
 const original = byModule.get(module.id);
 if (!source || original?.fileId !== source.fileId || original.pdfSha256 !== source.sha256) return [];
 const applications = reviewedApplications[module.id];
 if (applications) {
  return applications.flatMap((item, index) => {
   const question = buildItem(module, item, `edited-application-${index + 1}`, item.target);
   return question ? [question] : [];
  });
 }
 const acceptedPages = new Set([...(source.verifiedRecallPages ?? []), ...source.discussionPages]);
 const glossary = module.pdfLesson?.vocabularyBank.flatMap(entry =>
  entry.term ? [{term:entry.term, quote:entry.text, page:entry.page, selection:'module-definition'}] : []) ?? [];
 const seen = new Set<string>();
 const extra = (extraDefinitions as Record<string, {pdfSha256:string; anchors:LearningTarget[]}>)[module.id];
 const anchors: LearningTarget[] = [];
 for (const entry of [...glossary, ...original.anchors, ...(extra?.pdfSha256 === source.sha256 ? extra.anchors : [])]) {
  const term = entry.term.trim();
  const quote = entry.quote.replace(/\s+/g, ' ').trim();
  const key = normalize(term);
  if (seen.has(key) || generic.has(key) || !acceptedPages.has(entry.page) ||
      (module.id === 'g7-q3-m5' && entry.page === 11 && entry.selection === 'module-definition') ||
      !term || term.length > 55 || quote.length < 32 || quote.length > 450 ||
      /_{2,}|https?:|[?]|\b(?:directions|write your|choose the|answer key)\b/i.test(quote) ||
      masked(quote, term) === quote) continue;
  seen.add(key);
  anchors.push({...entry, term, quote});
 }
 const questions = (authored[module.id] ?? []).flatMap((item, index) => {
  const question = buildItem(module, item, `edited-${index + 1}`, `application-${normalize(item.prompt)}`);
  return question ? [question] : [];
 });
 const applicationsFromEarlierReview = [
  ...(quizApplications[module.id] ?? []),
  ...(pastTenseQuiz[module.id] ?? []),
  ...(module.id === 'g8-q2-m1' ? [...visualVerbalHardQuiz, ...visualVerbalModerateQuiz] : []),
  ...(module.id === 'g7-q1-m3' ? voiceQuiz : []),
 ];
 for (const [index, item] of applicationsFromEarlierReview.entries()) {
  const question = buildItem(module, item, `edited-application-${index + 1}`, item.target);
  if (question) questions.push(question);
 }
 const printed = (printedDrafts as Record<string, {
  fileId: string; sha256: string; questions: Array<Omit<EditorialItem, 'mode' | 'difficulty' | 'explanation'> & {number: number}>;
 }>)[module.id];
 if (printed?.fileId === source.fileId && printed.sha256 === source.sha256) {
  for (const item of printed.questions) {
   if (item.number === 10) continue; // This excerpt omits the original question's formatting cue.
   const q = buildItem(module, {
    ...item, mode: 'analogyMaster', difficulty: 'moderate',
    explanation: `The source assessment key identifies “${item.answer}” for this question.`,
   }, `printed-${item.number}`, `printed-${item.number}`);
   if (q) questions.push(q);
  }
 }
 if (module.id === 'g7-q1-m1') {
  const relations = [...new Set(analogyQuizCases.map(c => c.relation))];
  analogyQuizCases.forEach((entry, index) => {
   const [first, second, third, fourth] = entry.pair;
   const pairText = `${first} : ${second} :: ${third} : ${fourth}`;
   const context = `${first} : ${second} :: ${third} : ________`;
   const difficulty = index < 5 ? 'easy' : 'moderate';
   const alternatives = [entry.relation, ...relations.filter(value => value !== entry.relation)].slice(0, 4);
   const completions = [fourth, ...entry.wrong];
   const common = {difficulty, page:entry.page, evidence:entry.quote, explanation:entry.why} as const;
   const items: EditorialItem[] = [
    {...common, mode:'analogyMaster', prompt:'Which relationship is shown by both pairs?', context:pairText, answer:entry.relation, choices:alternatives},
    {...common, mode:'missingPiece', prompt:'Complete the second pair using the relationship established by the first.', context, answer:fourth, choices:completions},
    {...common, mode:'typeHunter', prompt:'Type the relationship shown by both word pairs.', context:pairText, answer:entry.relation},
    {...common, mode:'crosswordGame', prompt:`Word clue from the analogy: ${third} relates to this word as ${first} relates to ${second}.`, answer:fourth},
    {...common, mode:'pictureHunt', prompt:'Choose the card that names the relationship shared by both pairs.', context:pairText, answer:entry.relation, choices:alternatives},
   ];
   for (const item of items) {
    const question = buildItem(module,item,`worked-${index+1}`,`worked-${index+1}`);
    if (question) questions.push(question);
   }
  });
 }
 for (const [index, anchor] of anchors.entries()) {
  const clue = masked(anchor.quote, anchor.term);
  const direct = definition(anchor.quote, anchor.term);
  const alternatives = anchors.filter(other => other !== anchor && masked(anchor.quote, other.term) === anchor.quote);
  const choices = [anchor.term, ...alternatives.slice(0, 3).map(other => other.term)];
  const context = direct ? direct[0].toUpperCase() + direct.slice(1) + '.' : clue;
  if (direct) {
   const comparableDefinitions = [...new Set(alternatives.flatMap(other => {
    const description = definition(other.quote, other.term);
    return description && normalize(description) !== normalize(direct) ? [description] : [];
   }))].slice(0, 3);
   if (comparableDefinitions.length === 3) {
    for (const mode of ['analogyMaster', 'pictureHunt'] as const) {
     const question = buildItem(module, {
      mode, difficulty:'moderate', prompt:'Which explanation belongs to this term?', context:anchor.term,
      answer:direct, choices:[direct,...comparableDefinitions], page:anchor.page,
      evidence:anchor.quote, explanation:anchor.quote,
     }, `definition-match-${index + 1}`, `concept-${index + 1}`);
     if (question) questions.push(question);
    }
   }
  }
  for (const mode of modes) {
   const usesChoices = mode === 'analogyMaster' || mode === 'missingPiece' || mode === 'pictureHunt';
   if (usesChoices && choices.length < 4) continue;
   // Prioritize clear definitions. Keep the medium tier for interpreting an
   // explanation, and reserve hard for separately authored applications.
   const difficulty = levels[direct ? 0 : 1];
   const prompt = mode === 'missingPiece' ? 'Complete the lesson statement with the concept it describes.'
    : mode === 'crosswordGame' ? 'Solve the clue using a term from this lesson.'
    : mode === 'typeHunter' ? 'Type the lesson term described in the clue.'
    : mode === 'pictureHunt' ? 'Which concept card matches the clue?'
    : 'Which lesson concept best matches this description?';
   const q = buildItem(module, {
    mode, difficulty, prompt, context: mode === 'missingPiece' ? clue : context,
    choices: usesChoices ? choices : undefined, answer: anchor.term, page: anchor.page,
    evidence: anchor.quote, explanation: anchor.quote,
   }, `source-${index + 1}`, `concept-${index + 1}`);
   if (q) questions.push(q);
  }
 }
 const seenQuestions = new Set<string>();
 const reviewed = module.id === 'g7-q1-m1' ? questions.filter(question => question.type !== 'pictureHunt').concat(
  analogyPictureHunt.flatMap((item,index) => {
   const q = buildItem(module,item,`edited-picture-pair-${index + 1}`,item.target);
   return q ? [q] : [];
  }),
 ) : questions;
 return reviewed.filter(question => {
  if (question.type === 'pictureHunt' && !question.sourceGraphic && !question.pictureOptions?.every(option => option.sourceGraphic)) return false;
  const signature = [question.type, question.difficulty, normalize(question.contextSentence || question.sourceGraphic?.transcript || question.prompt)].join('|');
  if (seenQuestions.has(signature)) return false;
  seenQuestions.add(signature);
  return true;
 });
}
