import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Case = [topic:string, record:string, opinion:string, policy:string, check:string];
const cases: Case[] = [
 ['Library hours','The library closes at 5 p.m. on school days.','The library is the most peaceful place on campus.','The school should keep the library open until 6 p.m. on Fridays.','the library’s posted hours'],
 ['School fair','Thirty stalls opened at the school fair.','The craft stalls were the most entertaining.','The organizers should reserve two stalls for new clubs.','the organizers’ list of open stalls'],
 ['Team schedule','Practice begins at 4 p.m. on Tuesdays.','The early practice sessions are more enjoyable.','The coach should shift practice to the covered court in the rain.','the team timetable'],
 ['Notebook sale','The listed notebook price is ₱25.','The blue notebook has the nicest cover.','The shop should display prices beside every notebook.','the shop’s shelf label or receipt'],
 ['Class garden','The class planted twelve seedlings on Monday.','The garden looks better with more flowers.','Each group should check the garden before leaving on Friday.','the planting log with the Monday entry'],
 ['School bus','The first bus stops at Gate 2 at 7 a.m.','The ride to school feels too long.','The school should publish a weekly bus timetable.','the official timetable and its Gate 2 row'],
 ['Chess club','The club met on four Wednesdays in June.','Chess is the most interesting lunchtime activity.','The club should lend one set to each new member.','the June meeting register'],
 ['Book swap','Fifty books were donated for the swap.','Mystery stories make the best prizes.','The organizers should sort titles by reading level before opening.','the book swap donation count'],
 ['School exhibit','The program lists the photo show in Room 4.','The photo show is more moving than the short film.','The school should run the exhibit for a second week.','the exhibit program’s room listings'],
 ['Clinic notice','The clinic received twenty visitors on Monday.','The waiting area feels too crowded.','The clinic should post a larger sign showing where to wait.','the aggregate visitor count for Monday'],
 ['Rehearsal','The drama group booked the hall for two hours.','The final scene is the most memorable.','The group should reserve the hall one day before each rehearsal.','the hall booking slip'],
 ['Class poll','Twenty-three respondents chose Saturday.','Saturday is the best day for the class event.','The class should hold a runoff poll before choosing a date.','the poll tally by response'],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
const claimTypes = ['fact','value','policy'] as const;
const claimPurpose = {
 fact:'It makes an assertion that can be tested against records or observations.',
 value:'It expresses a judgment of worth or preference.',
 policy:'It urges a specific action.',
};
const claimEvidence = {
 fact:'A claim that reports, describes, predicts and shows cause and effect.',
 value:'A claim that gives judgment about morality, beauty, merit or wisdom.',
 policy:'A claim that urges that an action be taken or discontinued in specific policies.',
};
const factRule = 'A fact is a specific detail that can be proven as true based on objective evidence.';
const opinionRule = 'An opinion is a feeling, judgment, belief, or conclusion that cannot be proven true by objective evidence.';

function factItems([topic, fact, opinion, policy, check]: Case, difficulty: DifficultyLevel, index: number): TenseItem[] {
 const focusOpinion = index % 2 === 1;
 const label = focusOpinion ? 'opinion' : 'fact';
 const selected = focusOpinion ? opinion : fact;
 const note = focusOpinion ? `“${opinion}” expresses a personal judgment. ${check[0].toUpperCase()+check.slice(1)} can help verify the separate factual assertion.`
  : `“${fact}” is checkable against ${check}. It does not depend on anyone’s preference.`;
 const common = {difficulty,page:10,evidence:focusOpinion?opinionRule:factRule,explanation:note,target:`record-${index+1}`};
 const combined = `“${fact}” “${opinion}”`;
 const reasons = ['It can be measured or verified against records.','It expresses a personal judgment.','It asks a reader for information.','It gives an instruction to follow.'];
 const context = difficulty==='hard' ? `${topic}. ${combined} Focus on “${selected}”` : `${topic}. “${selected}”`;
 const labelPrompt = difficulty==='hard' ? 'Name the type of the focus statement after separating it from the other claim.'
  : 'Is the statement a fact or an opinion?';
 const wordClue = index % 3 === 0 && difficulty !== 'easy'
  ? {answer:'evidence',prompt:'Type the lesson word for information that can verify a factual claim.',context:`${topic}: “${fact}” You consult ${check}.`}
  : {answer:label,prompt:labelPrompt,context};
 const choiceList = [fact,opinion,policy,`Is the information about ${topic.toLowerCase()} correct?`];
 const master = difficulty==='easy'
  ? {context:`Read the statements about ${topic.toLowerCase()}.`,choices:choiceList,answer:selected,
     prompt:focusOpinion?'Which statement expresses a personal opinion?':'Which statement can be checked as a factual claim?'}
  : {context,choices:reasons,answer:reasons[Number(focusOpinion)],prompt:'What justifies the classification of the focus statement?'};
 const picture = difficulty==='hard'
  ? {choices:[`Consult ${check}.`,'Ask a classmate which version they prefer.','Count the positive reactions to the post.','Compare the neatness of the two text panels.'],
     answer:`Consult ${check}.`,prompt:'Which action could verify the factual statement on the card?'}
  : {choices:choiceList,answer:selected,prompt:focusOpinion?'Which caption is a judgment about the pictured topic?':'Which caption can be verified using a record or direct observation?'};
 return [
  {...common,mode:'analogyMaster',...master},
  {...common,mode:'missingPiece',prompt:labelPrompt,context:`${context} Classification: ________.`,choices:['fact','opinion'],answer:label},
  {...common,mode:'pictureHunt',context:`${topic}. ${difficulty==='hard' ? combined : 'Select a caption.'}`,clueGraphic:quizNoticeGraphic(10,topic,difficulty==='hard'?combined:`Caption choices describe ${topic.toLowerCase()}.`),...picture,
   explanation:difficulty==='hard'?`Consult ${check} to check the factual statement.`:note},
  {...common,mode:'typeHunter',...wordClue},
  {...common,mode:'crosswordGame',...wordClue},
 ];
}

function claimItems([topic, fact, opinion, policy, check]: Case, difficulty: DifficultyLevel, index: number): TenseItem[] {
 const claims = {fact,value:opinion,policy};
 const type = claimTypes[(index+(difficulty==='hard'?1:0)) % claimTypes.length];
 const statement = claims[type];
 const common = {difficulty,page:8,evidence:claimEvidence[type],target:`claim-${index+1}`,
  explanation:`“${statement}” is a claim of ${type}. ${claimPurpose[type]}`};
 const context = `${topic}. Claim: “${statement}”`;
 const prompt = 'Identify the claim type using one word: fact, value, or policy.';
 const wordClue = difficulty==='hard' && type==='fact'
  ? {answer:'evidence',prompt:'Type the term for material gathered to test a claim of fact.',context:`${context} A reviewer checks ${check}.`}
  : {answer:type,prompt,context};
 const alternatives = [fact,opinion,policy,`What is the main issue concerning ${topic.toLowerCase()}?`];
 const rationale = [...Object.values(claimPurpose),'It asks a question without asserting a position.'];
 const master = difficulty==='easy'
  ? {prompt:`Which line makes a claim of ${type}?`,context:`Compare the claims about ${topic.toLowerCase()}.`,answer:statement,choices:alternatives}
  : {prompt:difficulty==='hard'?'Why is this claim classified by its main purpose?':'What does the claim mainly do?',
     context,answer:claimPurpose[type],choices:rationale};
 return [
  {...common,mode:'analogyMaster',...master},
  {...common,mode:'missingPiece',prompt:'Name the type of claim.',context:`${context} This is a claim of ________.`,answer:type,choices:[...claimTypes]},
  {...common,mode:'pictureHunt',prompt:difficulty==='hard'?'Which principle identifies the kind of claim on the card?':'What is the primary purpose of the claim on the card?',
   context,clueGraphic:quizNoticeGraphic(8,topic,statement),choices:rationale,answer:claimPurpose[type]},
  {...common,mode:'typeHunter',...wordClue},
  {...common,mode:'crosswordGame',...wordClue},
 ];
}

export const claimQuiz: Record<string,TenseItem[]> = {
 'g7-q3-m6':levels.flatMap(level=>cases.flatMap((item,index)=>factItems(item,level,index))),
 'g10-q2-m5':levels.flatMap(level=>cases.flatMap((item,index)=>claimItems(item,level,index))),
};
