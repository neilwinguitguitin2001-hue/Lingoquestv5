import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Performance = [title:string, excerpt:string, issue:string, strategy:string, label:string, observation:string];
const speeches: Performance[] = [
 ['Club opening','Today I will explain how to borrow a camera from the school office.','The first paragraph adds rules before the listeners know the topic.','Introduce the subject and briefly name the stages before explaining the rules.','introduction','An opening names the topic and gives listeners a reason to follow it.'],
 ['Workshop demo','Slide 1 repeats every word of a long spoken explanation.','Listeners are switching between a crowded slide and the speaker.','Show the three important steps on the slide and explain details aloud.','visual aid','The visual should help listeners follow the speech without having to read a second speech.'],
 ['Fair announcement','The speaker says all the dates, prices, and room numbers in one fast breath.','Listeners miss the times and locations.','Slow down and pause just before the most important times and locations.','pace','Pauses and a steady speaking rate give listeners time to process details.'],
 ['Debate transition','The speaker jumps from costs to safety without naming the shift.','The audience does not know that the second point has begun.','Say “My next point is safety” to show the shift.','signposting','Signposting identifies how the parts of a spoken text fit together.'],
 ['Mic check','The speaker’s voice is clear in the first row but cannot be heard at the back.','The audience cannot hear the words consistently.','Adjust the microphone and check the volume from the back row.','volume','Volume is how loud or soft the voice is for the listener.'],
 ['Practice round','The speaker runs over time and has not tried the speech with the slides.','The final section gets cut off.','Time a complete rehearsal with the slides, then shorten less important details.','rehearsal','Practice with a timer reveals where the speech needs trimming.'],
 ['Science talk','The speaker is unsure how to pronounce a key word and changes the pronunciation each time.','The word sounds different in each example.','Check a dictionary recording and practice the word clearly in a sentence.','pronunciation','This prepares the speaker to say the word clearly and consistently.'],
 ['Closing message','Immediately after the last example, the speaker walks away.','The audience has no closing reminder of the key point.','End with a short summary that returns to the purpose of the speech.','conclusion','The ending helps listeners remember what the speech set out to show.'],
 ['Panel opening','The speaker greets adults at a formal meeting with a sarcastic joke about the audience.','The choice of language clashes with the setting and purpose.','Choose a respectful greeting appropriate to the meeting.','tone','Tone is the attitude that listeners hear in the presentation.'],
 ['Book club','Several sentences start “um, like” before the presenter has a clear next thought.','The repeated fillers interrupt the flow of the speaker’s own ideas.','Use a short, silent pause to gather the next thought.','fluency','Replacing frequent fillers with planned pauses can make a speech easier to follow.'],
 ['Student council','A speaker reads the screen without ever looking up.','People at the sides disengage.','Look up from notes and acknowledge different parts of the audience.','eye contact','Looking toward listeners can support engagement when culturally appropriate.'],
 ['Room changes','The announcement says, “The two new meeting rooms is beside the office.”','The verb does not agree with its plural subject.','Change “is” to “are” so the verb agrees with “rooms”.','grammar','Subject–verb agreement is one part of spoken correctness.'],
];

const interviews: Performance[] = [
 ['First interview','“Tell me every detail of your toughest day.”','The interviewee has just arrived and looks unsure.','Start with a short question about their role before moving to a harder issue.','rapport','An easy opening helps the person feel comfortable.'],
 ['Open question','“Did the route change help?”','The interviewer needs the reason for the answer, not just yes or no.','Ask “How did the route change affect your trip?”','open question','The question invites a description and leaves room for different answers.'],
 ['Leading question','“The new club is better, isn’t it?”','The wording pushes the speaker toward agreement.','Ask “How do you compare the two clubs?”','leading question','A leading question suggests the reply the interviewer expects.'],
 ['Follow-up','“We moved it at lunchtime.”','The interviewer needs to know what the speaker means by “it”.','Ask “What did you move at lunchtime?”','clarification','A follow-up can clarify exactly what the speaker referred to.'],
 ['Listening check','“We need the blue form by Wednesday and the signed sheet by Friday.”','The listener wants to confirm the two deadlines.','Restate each form and its deadline, then ask if that is right.','paraphrase','A paraphrase checks whether the message was understood in the listener’s own words.'],
 ['One voice at a time','“First, the bus stopped at Gate B, then…”','The listener jumps in to criticize before hearing what happened next.','Let the speaker finish before asking about the route.','defer judgment','Hearing the full sequence helps someone judge the account more fairly.'],
 ['Recording','“I’ll switch on my recorder now.”','The guest has never been told the interview will be recorded.','Explain why a recording would help and ask permission before starting it.','permission','The interviewee should know about a recording and have the opportunity to agree.'],
 ['Rehearsal question','“Can you share a time the group got the timing right?”','The interviewer wants one specific story.','Invite the speaker to describe a particular rehearsal and what happened.','anecdote','An anecdote is a short account of a specific experience.'],
 ['Listening attention','“The first meeting is at two and the second is after sports.”','The listener is still reading messages on their phone.','Set aside the phone and focus on the speaker.','attention','Removing the distraction helps the listener understand the schedule.'],
 ['Conversational cues','“I changed my plan after I spoke to the librarian.”','The speaker pauses, but looks ready to continue.','Acknowledge what they said with a brief nod and wait for the next detail.','encouragement','A short acknowledgment can invite someone to continue speaking.'],
 ['Clear summary','“I can stay until four. I can move the table today, but I cannot paint until Friday.”','The partner needs to confirm which jobs are possible now.','Say “You can move the table today, and painting waits until Friday. Have I got that right?”','paraphrase','A brief restatement confirms the immediate task and its limit.'],
 ['Ending an interview','“That covers the questions I brought.”','The interviewer has finished gathering the needed information.','Thank the guest and explain what will happen next with the interview notes.','closing','A clear close acknowledges the person’s time and clarifies the use of the interview.'],
];

type Lesson = [cases:Performance[],page:number,evidence:string];
const lessons: Record<string,Lesson> = {
 'g7-q3-m2':[speeches,10,'Clarity. Speak clearly.'],
 'g7-q4-m2':[interviews,15,'Use open-ended questions and prompts. Avoid leading questions.'],
 'g8-q4-m6':[speeches,15,'introduce the subject, clarify its importance to the audience, state a thesis or intent'],
 'g10-q2-m8':[speeches,10,'The more you practice your speech, the more familiar it will be to you'],
};
const levels: DifficultyLevel[] = ['easy','moderate','hard'];

function items([cases,page,evidence]:Lesson,difficulty:DifficultyLevel,item:Performance,index:number): TenseItem[] {
 const [title,excerpt,issue,strategy,label,observation] = item;
 const alternatives = cases.filter(c=>c[4]!==label).slice(index%5,index%5+3);
 const strategies = [strategy,...alternatives.map(c=>c[3])];
 const choices = [label,...alternatives.map(c=>c[4])];
 const observations = [observation,...alternatives.map(c=>c[5])];
 const correct = difficulty==='hard'?observation:strategy;
 const options = difficulty==='hard'?observations:strategies;
 const focus = `${title}. ${excerpt} Situation: ${issue}`;
 const context = difficulty==='hard'?`${focus} Proposed response: ${strategy}`:focus;
 const prompt = difficulty==='hard'?'Which reason explains why the proposed response helps this audience?':'What should the speaker or listener do next?';
 const glossary = `${focus} Proposed response: ${strategy} Name its main technique: ${choices.join(' / ')}.`;
 const common={difficulty,page,evidence,target:`speaking-case-${index+1}`,explanation:observation};
 const missingPiece = label === 'leading question'
  ? {prompt:'Identify what makes this interview question biased.', context:`Original question: ${excerpt} ${issue} Question type: ________.`}
  : label === 'open question'
  ? {prompt:'Name the question type that invites a detailed answer.', context:`Original question: ${excerpt} Revised question: ${strategy.replace(/^Ask /,'')} Question type: ________.`}
  : {prompt:'Identify the key technique shown by the response.', context:`${focus} Proposed response: ${strategy} Technique: ________.`};
 return [
  {...common,mode:'analogyMaster',prompt,context,answer:correct,choices:options},
  {...common,mode:'pictureHunt',context,prompt,clueGraphic:quizNoticeGraphic(page,title,`${excerpt} ${issue}`),answer:correct,choices:options},
  {...common,mode:'missingPiece',...missingPiece,answer:label,choices},
  {...common,mode:'crosswordGame',prompt:'Enter the technique shown in the response.',context:glossary,answer:label},
  {...common,mode:'typeHunter',prompt:'Type the term for this technique.',context:glossary,answer:label},
 ];
}

export const speakingPracticeQuiz: Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>lesson[0].flatMap((item,index)=>items(lesson,level,item,index))),
]));
