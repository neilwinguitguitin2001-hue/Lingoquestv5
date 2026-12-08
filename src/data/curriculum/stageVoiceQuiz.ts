import type { DifficultyLevel } from '../../types/lingoquest';
import type { TenseItem } from './pastTenseQuiz';
import { quizNoticeGraphic } from './quizNoticeGraphic';

type Example = [title:string, delivery:string, answer:string, check:string, why:string];
const sound: Example[] = [
 ['Gate cue','The manager asks an actor to feel whether their throat vibrates at the start of “bag”. Focus on the initial consonant.','voiced','Compare the first consonants of bag and pack.','The /b/ in bag produces vocal-fold vibration.'],
 ['Bench cue','The actor feels a small puff of air when saying the first sound of “park”. Focus on the initial consonant.','voiceless','Compare park with bark, and focus on the first sound.','The /p/ in park is voiceless.'],
 ['One sound changes','In the lines “I see a fan” and “I see a van,” only the first sound of the last word changes.','minimal pair','Listen for the difference between /f/ and /v/.','Fan and van differ in only one sound in the same position.'],
 ['Sock prop','The prop note says “sock.” Focus on the first sound, /s/.','voiceless','Compare the beginning of sock with the beginning of zone.','The /s/ sound does not use regular vocal-fold vibration.'],
 ['Wake-up cue','The cue says “zip up the case.” Focus on the first sound in “zip”.','voiced','Say sip, then zip, and compare the vibration.','The /z/ sound uses vocal-fold vibration.'],
 ['Clear vowels','The speaker says “I found the seat,” then “I found the set.” Focus on the last two words.','minimal pair','Listen for seat and set while keeping the consonants unchanged.','Seat and set differ only in their vowel.'],
 ['Entrance cue','The line starts, “Come by the gate.” Focus on the final sound of “gate”.','voiceless','Compare gate with the final sound of fade.','The final /t/ in gate is voiceless.'],
 ['Bag on the stage','The line says, “Pick up the bag.” Focus on the final sound of “bag”.','voiced','Compare the last consonants in bag and back.','The final /g/ in bag is voiced.'],
 ['Two cards','A stage hand calls for a “cap,” then for a “cab.” Compare the last sounds.','minimal pair','The first two sounds stay the same in both words.','Cap and cab differ in only the final sound.'],
 ['Quiet line','The actor repeats “It was fine.” Focus on the /f/ at the start of “fine”.','voiceless','Compare fine with a word starting with /v/.','The /f/ sound is produced without regular vocal-fold vibration.'],
 ['Rehearsal cue','A director asks the cast to say “move right.” Focus on the last consonant of “move”.','voiced','Feel whether the voice is active while holding /v/.','The /v/ sound uses vibration.'],
 ['Two word endings','The actors compare “seed” and “seat” in separate practice lines.','minimal pair','Listen for one consonant changing at the end.','The words have the same vowel and differ only in /d/ versus /t/.'],
];

const prosody: Example[] = [
 ['Confirm the location','An actor asks a yes-or-no question and raises the voice at the end: “At the office?” ↑','rising intonation','Mark the direction of the voice at the very end.','The final upward movement sounds like a question seeking confirmation.'],
 ['Close the speech','The speaker ends the final statement with the voice going down: “The room is ready.” ↓','falling intonation','Check how the final syllable moves downward.','The pitch falls at the end of this completed statement.'],
 ['Different day','The actor corrects the date: “I said FRIDAY, not Thursday.” The capitalized word is prominent.','stress','Mark the word that receives special emphasis.','Emphasizing Friday directs attention to the correction.'],
 ['Pantry dialogue','“After the rehearsal / we can pack the props.” The slash marks the boundary between two groups of words.','juncture','Pause briefly at the slash while keeping each phrase together.','The pause helps listeners hear the boundary between ideas.'],
 ['Pitch comparison','The director asks one actor to say “hello” in a higher voice than in the previous take, using the same ending pattern.','pitch','Compare the highness of the voice between the two takes.','The instruction changes the pitch level while keeping the contour consistent.'],
 ['Repeat to confirm','A listener repeats “The small room?” ↑ with an upward ending to check what was said.','rising intonation','Trace the movement across the final word.','The voice rises at the end as the listener seeks confirmation.'],
 ['Final command','The actor says “Leave the bag here.” ↓ The voice moves down on the last part.','falling intonation','Listen for the downward ending of a complete command.','The downward movement marks falling intonation.'],
 ['Name the mover','“MIA carried the box.” The actor needs to correct someone who thought Pia did it.','stress','Make Mia more prominent while leaving the rest of the line unchanged.','The emphasis tells the audience which name is being corrected.'],
 ['Two messages','“Wait here / until the bell rings.” The slash separates the command and its time condition.','juncture','Use a brief boundary after here.','Juncture helps listeners group the words together.'],
 ['Two voices','The rehearsal note says to keep the sentence’s pattern the same but use a lower voice throughout.','pitch','Compare the overall voice level without changing which word is stressed.','Pitch describes the highness or lowness of the voice.'],
 ['Boarding cue','The actor asks “Is this our bus?” ↑ with an upward ending.','rising intonation','Mark the end movement to show a request for confirmation.','The rising contour matches the actor’s yes-or-no question in this delivery.'],
 ['Speaker switch','“That is the crate / I will open it next.” The slash separates two independent messages.','juncture','Make an audible boundary at the slash.','The boundary helps listeners hear where the first thought ends.'],
];

const stage: Example[] = [
 ['Turn-taking','An actor points to the stool without speaking so another actor knows where to sit.','gesture','Check what the pointing hand contributes.','The hand movement communicates location without words.'],
 ['Character reaction','A character frowns and raises both eyebrows while remaining silent.','facial expression','Focus on the character’s face.','The face conveys the character’s reaction.'],
 ['Spacing cue','A character stays across the room instead of approaching a friend.','personal space','Notice the distance between the actors.','Distance can signal the relationship or tension within the scene.'],
 ['Entrance cue','“Please wait in the hallway,” says the stage manager.','spoken words','Notice how the instruction is stated.','The stage manager sends the instruction verbally.'],
 ['Giving reassurance','A character says “It’s alright,” softly and slowly. Focus on the manner of speaking.','tone of voice','Compare a gentle delivery with an angry delivery of the same words.','The manner of speaking changes how the line is understood.'],
 ['Showing discomfort','An actor turns their shoulders away and curls inward while listening.','posture','Notice the position of the shoulders and body.','Body position can convey withdrawal or discomfort in the scene.'],
 ['Hand cue','Without speaking, an actor holds up a palm to ask the other character to stop.','gesture','Notice how the hand replaces a spoken request.','A deliberate hand motion communicates the request.'],
 ['Attention cue','A speaker turns their gaze toward a listener who is about to respond.','eye contact','Notice who is looking at whom.','The direction of the gaze can invite the listener to take a turn.'],
 ['Actor reaction','The actor’s smile fades and their lips press together when the letter is read.','facial expression','The words of the scene stay the same. Watch the face.','The change in facial expression gives a wordless response to the news.'],
 ['Fast exit','The stage note says to announce “Let’s get out of here” in a sharp, urgent manner. Focus on the delivery quality.','tone of voice','Deliver the same words with two different attitudes.','The voice quality can convey urgency while the spoken words remain the same.'],
 ['Actor stance','The lead actor plants both feet and stands square to the doorway.','posture','Notice the position of the actor’s body.','Stance is one way posture communicates the actor’s readiness.'],
 ['Line of dialogue','An actor says “The key is under the chair.” Focus on how the location is communicated.','spoken words','Ignore the set and look at the sentence spoken aloud.','The verbal statement supplies the key’s location.'],
];

const spoken: Example[] = [
 ['Slow schedule','A host changes from clear, even pacing to rushing through a list of dates until they become hard to follow.','fluency','Review how smoothly the words move and whether listeners can keep up.','Rate and smooth delivery affect fluency.'],
 ['Respectful greeting','At a memorial meeting the speaker uses a playful, teasing voice with otherwise correct words.','tone','The problem is the speaker’s attitude toward the occasion.','Tone should fit both the purpose and the listeners.'],
 ['Missing connection','The speaker moves from room rules to costs with no linking phrase or introduction to the shift.','cohesion','Add a phrase that signals the move to costs.','Signposting shows how one idea connects to the next.'],
 ['Grammar trouble','“The new rooms is on this floor” appears on the recording transcript.','correctness','Check the subject “rooms” and its verb.','Rooms is plural, so the verb should be are.'],
 ['Debate pace','Long hesitations inside nearly every short phrase make the point hard to follow.','fluency','Practice the line in short thought groups.','Frequent unexpected hesitations interrupt the flow of speech.'],
 ['Classmate interview','The interviewer sounds dismissive when asking a classmate to describe their work.','tone','Keep the question but use a respectful voice.','The attitude carried by the voice affects how the question will be received.'],
 ['Speech outline','The presenter mentions several actions in random order and never names the final recommendation.','cohesion','Organize the reasons before stating the recommendation.','Connected and sequenced points make the argument easier to follow.'],
 ['Word choice','The speaker uses “borrow” while explaining how a shop permanently sells its products.','correctness','Choose a word matching the permanent transaction.','Vocabulary needs to fit the action described.'],
 ['Sports assembly','The announcer repeatedly stops before finishing each word group, although the words are accurate.','fluency','Listen for smooth phrasing across the group.','Smooth phrasing helps the audience understand the whole message.'],
 ['Apology','The speaker apologizes for a delay in a mocking voice.','tone','Keep the message and replace the mocking manner with a sincere one.','The voice signals an attitude that clashes with the purpose.'],
 ['Guide talk','The speaker presents three rooms in sequence but gives no markers when moving from one to the next.','cohesion','Add simple signposts such as “In the next room”.','Signposts help the listener follow the organization.'],
 ['Pronunciation test','The speaker uses the wrong sounds for a key word so the audience hears a different word.','correctness','Check the word’s pronunciation before recording again.','Pronouncing a word clearly and accurately is part of correctness.'],
];

const levels: DifficultyLevel[] = ['easy','moderate','hard'];
type Lesson = [examples:Example[],page:number,evidence:string];
const lessons: Record<string,Lesson> = {
 'g9-q4-m12':[stage,9,'Together, the following nonverbal signals and cues communicate your interest and investment in others.'],
 'g9-q4-m13':[sound,10,'Voiced consonants are consonant sounds that are made by vibrating the vocal cords.'],
 'g9-q4-m14':[prosody,8,'Such acoustic variants include pitch, stress, juncture and intonation.'],
 'g10-q1-m8':[spoken,10,'whether the text heard conveys fluency, tone, cohesion, and correctness.'],
};
function items([examples,page,evidence]:Lesson,difficulty:DifficultyLevel,[title,delivery,answer,check,why]:Example,index:number):TenseItem[] {
 const labels = [...new Set(examples.map(item=>item[2]))];
 const distinct = labels.filter(label=>label!==answer);
 const choices = [answer,...distinct.slice(index%Math.max(1,distinct.length-2),index%Math.max(1,distinct.length-2)+3)];
 const alternatives = examples.filter(item=>item[2]!==answer).slice(index%4,index%4+3);
 const context = `${title}. Delivery notes: ${delivery}`;
 const pick = difficulty==='easy'?{prompt:'Which feature do the delivery notes demonstrate?',answer,choices}
  :difficulty==='moderate'?{prompt:'Which additional check would help identify the feature?',answer:check,choices:[check,...alternatives.map(i=>i[3])]}
  :{prompt:'Which explanation is supported by the delivery notes?',answer:why,choices:[why,...alternatives.map(i=>i[4])]};
 const wordClue = `${context} Enter a lesson term from ${labels.join(' / ')}.`;
 const common = {difficulty,page,evidence,target:`delivery-note-${index+1}`,explanation:why};
 return [
  {...common,mode:'analogyMaster',context,...pick},
  {...common,mode:'pictureHunt',context,...pick,clueGraphic:quizNoticeGraphic(page,title,delivery),choices:pick.choices.length===3?[...pick.choices,'unrelated sound effect']:pick.choices},
  {...common,mode:'missingPiece',prompt:'Name the feature described in the delivery notes.',context:`${context} Label: ________.`,answer,choices},
  {...common,mode:'crosswordGame',prompt:'Enter the name of the indicated feature.',context:wordClue,answer},
  {...common,mode:'typeHunter',prompt:'Type the term for the feature in the delivery notes.',context:wordClue,answer},
 ];
}
export const stageVoiceQuiz: Record<string,TenseItem[]> = Object.fromEntries(Object.entries(lessons).map(([id,lesson])=>[
 id,levels.flatMap(level=>lesson[0].flatMap((item,index)=>items(lesson,level,item,index))),
]));
