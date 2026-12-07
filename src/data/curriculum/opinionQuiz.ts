import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Reply = [title:string, observation:string, speaker:string, signal:string, goal:string, completion:string, support:string];
const replies: Reply[] = [
 ['Reading corner','The corner had four seats. Its log shows six or more readers at lunch all week, with some left standing.','The school should add seats.','I agree','plain agreement','the room needs more seats at lunch.','The log shows more readers than seats at lunch throughout the week.'],
 ['Bottle bin','A sign said to put empty bottles in the blue bin. The video shows a green bin instead.','The direction is clear for everyone.','I disagree','polite disagreement','the sign and the video point to different bins.','The sign and the clip use different bin colors.'],
 ['Class timetable','The old schedule lists the test on Monday. A note says there may be a change.','The test definitely moved to Tuesday.','I’m not sure','doubt','we should check the updated schedule.','The note does not confirm a new date.'],
 ['Rehearsal plan','The group has two rooms. One room is twice as large as the other.','The larger room gives the dancers more space.','I agree','plain agreement','the dancers need enough space to practice together.','The measurements show a difference in room size.'],
 ['Library cover','A title is printed in pale yellow on a white background.','The title will be easy to read from the back.','I disagree','polite disagreement','stronger contrast would make the title easier to read.','Pale letters against white have low contrast.'],
 ['Fair proposal','The plan gives every club the same 15-minute setup period. One club says it needs longer.','Fifteen minutes will suit every club.','I’m not sure','doubt','we need to check the different setup tasks first.','The available plan does not explain each club’s setup time.'],
 ['Class project','The directions say to cite a source for each numerical claim.','The report needs to show where its figures came from.','I agree','plain agreement','the figures should be traceable.','The task requires sources for the figures.'],
 ['Late bus','A schedule shows a bus stops at Gate B. A video caption says Gate D.','The caption alone settles the bus location.','I disagree','polite disagreement','we should check the current schedule or ask the route office.','The two sources disagree about the location.'],
 ['Gate map','The arrows on a map end near two doors. The labels are hard to see.','That arrow definitely leads to the office.','I’m not sure','doubt','we should ask which door the symbol refers to.','Neither door label is clear on this map.'],
 ['Book display','The sign shows the shelves are organized by subject. Some labels face the wall.','Turning the labels around would be helpful.','I agree','plain agreement','readers could locate the subjects faster.','Several labels can’t be seen from the entrance.'],
 ['Screen notice','Only the first row can read the small text on a projected notice.','The current text size works for the full room.','I disagree','polite disagreement','the teacher should show the key lines at a larger size.','Readers farther back cannot see the text clearly.'],
 ['Sports report','A short clip shows one goal. It does not show the final score.','That goal definitely won the game.','I’m not sure','doubt','we need to see when it happened and check the result.','The short clip does not show the final result.'],
];

type Signal = [marker:string, why:string, rest:string, wrong:string[]];
const signals: Signal[] = [
 ['I feel','Express a personal feeling.','glad the choir included a new song.',['In the recording','The notice says','At seven']],
 ['In my experience','Introduce an opinion based on first-hand experience.','the side entrance is easier for carrying equipment.',['From the timetable','On Monday','At the side entrance']],
 ['Maybe','Offer a tentative possibility.','moving the sign closer to the door would help.',['Therefore','For example','Nevertheless']],
 ['I hope','Express a wish for what happens next.','the club keeps the reading corner open after class.',['The register shows','According to the hours','At 2 p.m.']],
 ['It seems','Show an impression from limited evidence.','that the back row has trouble seeing the screen.',['The title reads','For reference','At the front']],
 ['I think','State a personal view.','the last scene works better as a short conversation.',['The program states','For the record','On page one']],
 ['For me','Signal a personal preference.','the simpler layout is easier to read.',['Under the heading','In this sample','At the next step']],
 ['I am certain that','Express strong confidence in a view.','a larger sign would solve this visibility problem.',['Possibly','It might be that','Perhaps']],
 ['I might be wrong','Show uncertainty before offering a view.','but the interview seems to favor the first speaker.',['I am certain','I have no doubt','I am convinced']],
 ['In my opinion','Mark a statement as a personal judgment.','the short version tells the story more clearly.',['The form says','In the schedule','At the meeting']],
 ['I love','Introduce a strong personal preference.','the way the second poster uses color.',['The table lists','The guide states','The schedule shows']],
 ['Perhaps','Offer a possibility while staying open to other explanations.','the labels were changed after the photo was taken.',['Certainly','Definitely','Without doubt']],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
function opinion(difficulty:DifficultyLevel, [marker,why,rest,wrong]:Signal,index:number): TenseItem[] {
 const stem = `${why} Complete: ________ ${rest}`;
 const sentence = `“${marker} ${rest}”`;
 const common = {difficulty,page:10,evidence:'The group of words that introduces opinions are called opinion-marking signals.',
  target:`opinion-signal-${index+1}`,explanation:`“${marker}” introduces the speaker’s own view. ${why}`};
 const choices = [marker,...wrong];
 const directions = [why,...signals.filter(entry=>entry[1]!==why).slice(index%4,index%4+3).map(entry=>entry[1])];
 const idea = difficulty==='easy'?{prompt:'Which signal fits the speaker’s intention?',context:stem,answer:marker,choices}
  :{prompt:'Which intention does the opinion marker communicate?',context:sentence,answer:why,choices:directions};
 const wordClue = `${stem} Select the signal to enter from ${choices.join(' / ')}.`;
 return [
  {...common,mode:'analogyMaster',...idea},
  {...common,mode:'missingPiece',context:stem,prompt:'Fill the gap with the signal that conveys the intended attitude.',answer:marker,choices},
  {...common,mode:'pictureHunt',...idea,clueGraphic:quizNoticeGraphic(10,'Writer’s note',idea.context)},
  {...common,mode:'typeHunter',prompt:'Type the signal that marks the opinion.',context:wordClue,answer:marker},
  {...common,mode:'crosswordGame',prompt:'Enter the phrase for that attitude in the grid.',context:wordClue,answer:marker},
 ];
}

function dialogue(difficulty:DifficultyLevel, [title,observation,speaker,signal,goal,completion,support]:Reply,index:number): TenseItem[] {
 const common = {difficulty,page:4,evidence:'It requires that you carefully consider arguments/evidence for and against the particular position or viewpoint raised in the material.',
  target:`reply-${index+1}`,explanation:`${support} The reply uses ${goal} to respond to the speaker’s claim.`};
 const caseText = `${title}. Viewed material: ${observation} A viewer says, “${speaker}”`;
 const markers = ['I agree','I disagree','I’m not sure','To change the subject'];
 const reasons = [support,...replies.filter(r=>r[0]!==title).slice(index%4,index%4+3).map(r=>r[6])];
 const prompt = difficulty==='hard'?'Which reason backs up the appropriate response to the claim?':'Which opening best fits what the material shows?';
 const answer = difficulty==='hard'?support:signal;
 const choices = difficulty==='hard'?reasons:markers;
 const word = goal==='plain agreement'?'agreement':goal==='polite disagreement'?'disagreement':'doubt';
 const context = `${caseText} Reply: “${signal}. ${completion[0].toUpperCase()+completion.slice(1)}”`;
 const wordClue = `${caseText} How should a careful response begin? Enter agreement, disagreement, or doubt.`;
 return [
  {...common,mode:'analogyMaster',prompt,context:caseText,answer,choices},
  {...common,mode:'missingPiece',prompt:'Choose the opening that fits the intended reaction.',context:`${caseText} The response should express ${goal}. ________.`,answer:signal,choices:markers},
  {...common,mode:'pictureHunt',prompt,context:caseText,clueGraphic:quizNoticeGraphic(4,title,observation),answer,choices},
  {...common,mode:'typeHunter',prompt:'Type the position the responder takes.',context:wordClue,answer:word},
  {...common,mode:'crosswordGame',prompt:'Name the stance in the response.',context,answer:word},
 ];
}

export const opinionQuiz: Record<string,TenseItem[]> = {
 'g8-q2-m2':levels.flatMap(difficulty=>signals.flatMap((item,index)=>opinion(difficulty,item,index))),
 'g9-q3-w3':levels.flatMap(difficulty=>replies.flatMap((item,index)=>dialogue(difficulty,item,index))),
};
