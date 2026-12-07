import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Rule = 'can' | 'can’t' | 'must' | 'must not';
const functions: Record<Rule, string> = {
 can:'permission', 'can’t':'prohibition', must:'obligation', 'must not':'prohibition',
};
const levels: DifficultyLevel[] = ['easy','moderate','hard'];
const ruleEvidence = {
 permission:"'Can' is most often used to ask for or give permission",
 prohibition:"'Can't' and 'mustn't' (must not) are used to show that some- thing is prohibited",
 obligation:"'Have to' and 'must' are both used to express obligation.",
};
type Case = [place:string, sign:string, action:string, modal:Rule, revision:string, effect:string];
const notices: Case[] = [
 ['Library','Drinks allowed at the water station only','drink at the water station','can','Drinks are welcome at the water station.','This allows drinks at one specific place.'],
 ['Equipment desk','Return each headset before 4 p.m.','return the headset before four','must','The return deadline is 4 p.m. for every headset.','Returning it before the deadline is required.'],
 ['Art exhibit','Photography prohibited inside','take pictures in the gallery','can’t','Photography is forbidden inside the gallery.','The ban applies to taking pictures inside.'],
 ['Sports field','Members welcome to practice after 3 p.m.','practice after three','can','Members are welcome to train after 3 p.m.','Members are allowed to practice after the stated time.'],
 ['School laboratory','Protective glasses required for entry','wear protective glasses to enter','must','Protective glasses are a condition of entry.','The rule requires glasses for anyone entering.'],
 ['Gym store room','No entry for visitors','enter the store room as a visitor','must not','Access to the equipment room is closed to visitors.','The rule prohibits visitor entry.'],
 ['Ticket booth','Bring one printed ticket for admission','bring a printed ticket to get in','must','Admission requires a paper copy of the ticket.','Admission depends on bringing a printed ticket.'],
 ['Reading room','Silent reading only','play music out loud in the reading room','must not','Audio that other readers can hear is forbidden.','Playing music aloud would break the silence rule.'],
 ['Workshop','Choose any unreserved seat','choose an unreserved seat','can','Any seat without a reservation is available to you.','The available seats are allowed choices.'],
 ['Bus notice','Keep aisles clear of bags','leave a bag in the aisle','can’t','The bus company forbids bags in the aisle.','Leaving a bag in the aisle is forbidden.'],
 ['Rehearsal','Sign in before going backstage','sign in before going backstage','must','Backstage access requires signing in first.','Signing in is a condition for going backstage.'],
 ['Bike rack','Members welcome to lock bikes here','lock your bike here if you are a member','can','Members have permission to use this rack.','The rule allows members to use the rack.'],
];

export const modalQuiz: TenseItem[] = levels.flatMap(difficulty => notices.flatMap((entry, index) => {
 const [place, sign, action, modal, revision, effect] = entry;
 const meaning = functions[modal] as keyof typeof ruleEvidence;
 const options = modal === 'can’t' ? ['can','can’t','must','need not']
  : modal === 'must not' ? ['can','must not','must','need not'] : ['can','must not','must','need not'];
 const sentence = (word: string) => `You ${word} ${action}.`;
 const gap = sentence('________');
 const text = `${place}: ${difficulty === 'easy' ? sign : revision}`;
 const explanation = `${effect} “${sentence(modal)}” expresses ${meaning}.`;
 const common = {difficulty,explanation,page:4,evidence:ruleEvidence[meaning],target:`notice-${index + 1}`};
 const crossword = meaning === 'prohibition' ? 'prohibition' : meaning;
 const details = difficulty === 'hard'
  ? [effect, 'The rule leaves this action to each person’s choice.', 'The rule establishes a deadline to review itself.', 'The rule specifies a duty to supervise other people.']
  : options.map(sentence);
 return [
  {...common,mode:'analogyMaster',prompt:difficulty === 'hard' ? 'Which interpretation preserves the effect of the original rule?' : 'Which sentence keeps the rule’s original meaning?',
   context:text,choices:details,answer:difficulty === 'hard' ? effect : sentence(modal)},
  {...common,mode:'missingPiece',prompt:'Complete the restatement using the modal that preserves the meaning.',
   context:`${text} → ${gap}`,choices:options,answer:modal},
  {...common,mode:'pictureHunt',prompt:difficulty === 'hard' ? 'Which interpretation preserves the scope of the posted rule?' : 'Which message belongs on a second sign with the same meaning?',
   clueGraphic:quizNoticeGraphic(4,place,difficulty === 'easy' ? sign : revision),context:text,choices:details,answer:difficulty === 'hard' ? effect : sentence(modal)},
  {...common,mode:'crosswordGame',prompt:'What function does the rule express for the named action? Enter one lesson term.',
   context:`${text} Action: ${action}.`,answer:crossword},
  {...common,mode:'typeHunter',prompt:'Type the lesson term for the function of this modal in the notice.',
   context:`${text} ${sentence(modal)}`,answer:meaning},
 ];
}));
