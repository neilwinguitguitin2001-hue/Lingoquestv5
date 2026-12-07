import type { DifficultyLevel } from '../../types/lingoquest';
import type { DigitalBlock } from './digitalContent';
import type { TenseItem } from './pastTenseQuiz';

type Style = 'frozen' | 'conversational' | 'consultative' | 'casual' | 'intimate';
type Exchange = [style: Style, setting: string, line: string, contrastingLine: string, reason: string];

const partOne: Exchange[] = [
 ['frozen','A school assembly repeats its official pledge each Monday.','We pledge to learn with honesty and serve with care.','Hi, everyone! Let’s talk about caring for our school.','The assembly recites the established pledge word for word.'],
 ['conversational','A student makes an informal welcome video for incoming classmates.','New here? Come with me and I’ll show you where to start.','We hereby declare the induction ceremony open.','A direct question and familiar wording invite viewers into a conversation.'],
 ['frozen','A club’s induction script prescribes the exact words each new member says.','I accept the duties of membership and promise to uphold this charter.','Yep, I’m ready to help. What should I do first?','The prescribed formula is repeated by every new member.'],
 ['conversational','A host explains a school podcast in a relaxed voice.','Got two minutes? Let’s figure out how to pack your bag faster.','Hear now the prescribed declaration of membership.','The host addresses listeners directly and uses everyday language.'],
 ['frozen','Two people at a wedding repeat a vow from the printed order.','I make this promise in the presence of these witnesses.','How’s everyone doing? Thanks for coming!','A vow delivered as a fixed part of the ceremony uses frozen style.'],
 ['conversational','A library volunteer records an informal book recommendation.','Like mysteries? I think you’ll enjoy this one.','Let the record show that I affirm my duty as a member.','The question and personal recommendation sound like everyday talk.'],
 ['frozen','A school choir introduces a ceremony using wording set down in its script.','We stand in honor of all who have served this community.','Hey, come on in! We saved you a seat.','The introduction follows the set ceremonial script.'],
 ['conversational','A club posts a friendly tutorial on borrowing a camera.','Need a camera? First, grab a request slip from the counter.','I solemnly promise to fulfill the obligations of this office.','The informal question and direct instructions engage the audience.'],
 ['frozen','A student council officer takes an oath using the official script.','I solemnly undertake to carry out the responsibilities of this office.','Okay, everyone, here’s what I’ll tackle first.','The speaker takes a formal oath in prescribed words.'],
 ['conversational','A gardener replies informally to viewers during a livestream.','You asked about watering. Let’s look at this plant together.','In accordance with this charter, I formally take this oath.','The host responds to viewers as participants in a conversation.'],
 ['frozen','A memorial program instructs participants to read the same response aloud.','We honor their memory and keep their service in our hearts.','If you’d like to share a memory, come sit with us.','The response is recited according to a fixed order and text.'],
 ['conversational','A student replies to suggestions in a relaxed school forum.','That’s a good idea. Has anyone tried making the labels bigger?','I hereby affirm that I shall faithfully serve this council.','The reply invites fellow forum members to continue the discussion.'],
];

const partTwo: Exchange[] = [
 ['consultative','A student gets advice from a librarian about selecting a source.','For that project, start with the local history shelf. What year are you researching?','Hey, read anything cool lately?','The librarian shares professional guidance and asks for information.'],
 ['casual','Two teammates chat before practice.','Hey, want to warm up together?','Describe where it hurts so I can check the right part of your leg.','Friends use relaxed wording during everyday talk.'],
 ['intimate','Twin siblings use a nickname only they know during a private talk.','Moonbeam, it happened again. The blue chair?','Hi there. Which chair would you like me to reserve?','The nickname and short reference rely on shared private knowledge.'],
 ['consultative','An apprentice asks a mechanic to explain a reading on a gauge.','That mark is the normal level. Tell me what you see once the dial settles.','You in for a game later?','The experienced speaker explains a technical detail and requests feedback.'],
 ['casual','Friends exchange relaxed messages about meeting up.','I’m by the gate. Grab a snack first if you want.','Your appointment is at three. Can you describe the issue before then?','The message is informal and easily understood among friends.'],
 ['intimate','A parent recognizes the private phrase their child uses when anxious.','Little Star, is this a quiet-corner day?','Where would you prefer to wait for the appointment?','The private phrase has meaning because the speakers know each other closely.'],
 ['consultative','A teacher meets a learner to discuss their draft.','Your second paragraph gives a useful example. What claim is it supporting?','Yo, did you see that funny sign?','The teacher supplies feedback and invites the learner to explain.'],
 ['casual','Two neighbors who know one another bump into each other by the stairs.','Hi! Nice day for a walk, isn’t it?','Only the two of us remember Rain Day, don’t we, Little Bean?','The neighbors use friendly everyday speech without a private code.'],
 ['intimate','Two close siblings agree on a quiet signal in a crowded room.','The owl signal? I know. We’ll leave in a minute.','Excuse me, where are the exits for this room?','The brief exchange depends on a private signal and shared understanding.'],
 ['consultative','A club leader interviews an experienced trainer about a new activity.','The youngest group needs a shorter session. How much time have you set aside?','Want to come hang out after school?','The trainer offers specialist advice and seeks relevant information.'],
 ['casual','Friends send short texts about weekend plans.','Running late. Save me a spot?','To give you directions, I need to know which station you’re leaving from.','The message fits an everyday exchange between friends.'],
 ['intimate','A grandparent and grandchild privately use a nickname about a shared memory.','My little Sunfish, want to tell me what really happened?','Good afternoon. Please tell me which book you’re looking for.','The personal nickname signals a close relationship and shared history.'],
];

const evidence: Record<Style,string> = {
 frozen:'Also known as fixed speech, it is the highest form of communicative style',
 conversational:'Uses language that resembles conversation.',
 consultative:'the speaker uses the participation and feedback of the listener.',
 casual:'Also known as informal style, it is usually used between, friends, or even insiders who have things to share.',
 intimate:'The last type is used in talks between two very close individuals.',
};
const levels: DifficultyLevel[] = ['easy','moderate','hard'];
const interpretations: Record<Style,string> = {
 frozen:'Use a set formula prescribed for a ceremony.',
 conversational:'Use everyday language to draw an audience into the exchange.',
 consultative:'Share professional guidance and invite the listener’s response.',
 casual:'Use relaxed everyday talk with friends or familiar people.',
 intimate:'Rely on short private expressions understood by close speakers.',
};

function exchangeGraphic(line: string): DigitalBlock {
 const lines = line.match(/.{1,36}(?:\s|$)|\S+/g)?.map(part => part.trim()) ?? [line];
 const bottom = 31 + lines.length * 23;
 return {
  type:'diagram', page:4, width:360, height:bottom+22, transcript:line,
  labels:lines.map((text,index)=>({text,x:24,y:37+index*23,size:17})),
  shapes:[{d:`M 7 7 H 352 V ${bottom} H 62 L 34 ${bottom+14} V ${bottom} H 7 Z`,fill:'#e5f5f2',stroke:'#26766c',width:2}],
 };
}

function styleItems(exchanges: Exchange[], styles: Style[]): TenseItem[] {
 return levels.flatMap(difficulty => exchanges.flatMap(([style, setting, line, contrastingLine, reason],index) => {
  const common = {difficulty,page:4,evidence:evidence[style],target:`exchange-${index+1}`,explanation:reason};
  const comparison = `${setting} A: “${line}” B: “${contrastingLine}”`;
  const quoted = `${setting} “${line}”`;
  const context = difficulty === 'hard' ? comparison : difficulty === 'moderate' ? quoted : setting;
  const difficultyPrompt = difficulty === 'hard' ? 'Which principle explains why line A suits this setting better than line B?'
   : 'Which principle best fits the speaker’s situation?';
  const pictureChoices = styles.map(value=>interpretations[value]);
  const gap = `${context} The suitable lesson style is ________.`;
  return [
   {...common,mode:'analogyMaster',prompt:difficultyPrompt,context,choices:pictureChoices,answer:interpretations[style]},
   {...common,mode:'missingPiece',prompt:'Complete the style label for this exchange.',context:gap,choices:styles,answer:style},
   {...common,mode:'pictureHunt',prompt:difficulty === 'hard'?'Use the dialogue panel and compare the two lines. Which principle fits line A?':'Which principle fits the speech shown in the dialogue panel?',
    context:comparison,clueGraphic:exchangeGraphic(line),choices:pictureChoices,answer:interpretations[style]},
   {...common,mode:'crosswordGame',prompt:'Enter the lesson’s style label as a crossword answer.',context,answer:style},
   {...common,mode:'typeHunter',prompt:'Type the one-word lesson label for the style the speaker should use.',context,answer:style},
  ];
 }));
}

export const communicativeStyleQuiz = {
 'g9-q1-w7':styleItems(partOne,['frozen','conversational','consultative','intimate']),
 'g9-q1-w8':styleItems(partTwo,['consultative','casual','intimate','frozen']),
};
