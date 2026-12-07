const sheets = {
 weather: [
  ['Night', 'Day', 'Rain', 'Puddle'],
  ['Wind', 'Fallen leaves', 'Tree', 'Cloud'],
 ],
 objects: [
  ['Wheel', 'Bicycle', 'Page', 'Book'],
  ['Shelf', 'Key', 'Lock', 'Car'],
  ['Garage', 'Tire', 'Open', 'Closed'],
 ],
 characters: [
  ['Happy', 'Sad', 'Grin', 'Frown'],
  ['Clap', null, 'Bee', null],
  ['Bird', 'Nest', 'Chick', 'Wing'],
 ],
 details: [
  ['On', 'Off', 'Soaked', 'Wet'],
  ['Leaf', null, 'Wall', 'Door'],
 ],
 settings: [
  ['Writing desk', 'School library', 'Workshop', 'Bus stop'],
  ['Sports court', 'Market', 'Garden', 'Auditorium'],
  ['Classroom', 'Quay', 'Family notebook', 'Bulletin board'],
 ],
 reviewed: [
  ['Smile', 'Hive', 'Road', 'Applaud'],
  ['Sports field', 'Book return cart', 'Library front desk', null],
 ],
 'coastal-clue-formats': [
  ['Clue format sources', 'Clue format record', 'Clue format dialogue', 'Clue format screen'],
  ['Clue format poster', 'Clue format editor', 'Clue format story', 'Clue format schedule'],
 ],
 'coastal-clue-scenes': [
  ['Clue scene wallet', 'Clue scene bus', 'Clue scene shop', 'Clue scene club'],
  ['Clue scene edits', 'Clue scene library', 'Clue scene credit', 'Clue scene paper'],
  ['Clue scene park', 'Clue scene compass', 'Clue scene scripts', null],
 ],
 'coastal-clue-objects': [
  ['Clue object train', 'Clue object clock', 'Clue object ticket', 'Clue object notebook'],
  ['Clue object lamp', 'Clue object laptop', 'Clue object microphone', 'Clue object form'],
  ['Clue object letter', 'Clue object basket', 'Clue object bag', 'Clue object water'],
 ],
} as const;

const scenes = new Map<string, { sheet: string; row: number; column: number; rows: number }>();
for (const [sheet, rows] of Object.entries(sheets)) {
 rows.forEach((terms, row) => {
  terms.forEach((term, column) => {
   if (term) scenes.set(term.toLowerCase(), { sheet, row, column, rows: rows.length });
  });
 });
}
export function pictureHuntScene(name: string) {
 return scenes.get(name.trim().toLowerCase());
}

// A title slot alone can describe an unrelated scenario. Require evidence in the
// displayed excerpt before adding an image, and keep the setting outside the answer set.
const noticeIllustrations: {titles: RegExp; evidence: RegExp; scene: string}[] = [
 {titles:/^(?:definition draft|editor’s draft|sentence editor|writer’s note)$/i,
  evidence:/\b(?:draft|proposed line|examine|introduce|complete|term)\b/i,scene:'Writing desk'},
 {titles:/^(?:classroom sharing|closed classroom)$/i,
  evidence:/\b(?:classroom|students lending pencils)\b/i,scene:'Classroom'},
 {titles:/^(?:a light on the quay)$/i,
  evidence:/\b(?:lamp|boat)\b/i,scene:'Quay'},
 {titles:/^(?:the family notebook)$/i,
  evidence:/\b(?:recipes|notebook)\b/i,scene:'Family notebook'},
 {titles:/^(?:book return cart|loan day)$/i,
  evidence:/\b(?:cart|late returns)\b/i,scene:'Book return cart'},
 {titles:/^(?:borrowing reminder)$/i,
  evidence:/\bfront desk\b[^]*\blibrary\b/i,scene:'Library front desk'},
 {titles:/^(?:joining the library|late library hours|library footfall|library hours|library operations|library paragraph|library poster|library trial)$/i,
  evidence:/\b(?:library|books|borrowing)\b/i,scene:'School library'},
 {titles:/^(?:class garden|garden article|garden labels|garden paragraph|garden plan|garden trial|school garden)$/i,
  evidence:/\b(?:garden|herbs|seedlings|bulbs|mulch|planters?|seeds)\b/i,scene:'Garden'},
 {titles:/^(?:market rent|market signs|market table|market traffic|the market bell)$/i,
  evidence:/\b(?:stall|stalls|vendors)\b/i,scene:'Market'},
 {titles:/^(?:bus route)$/i,
  evidence:/\b(?:timed waits|waiting|bus)\b/i,scene:'Bus stop'},
 {titles:/^(?:basketball schedule)$/i,
  evidence:/\bbasketball\b/i,scene:'Sports court'},
 {titles:/^(?:sports field)$/i,
  evidence:/\b(?:practice|train)\b/i,scene:'Sports field'},
 {titles:/^(?:class bulletin|paper reminder)$/i,
  evidence:/\b(?:projects|posting|reminder)\b/i,scene:'Bulletin board'},
 {titles:/^(?:the ramp|the open door|the first entry)$/i,
  evidence:/\b(?:door|doorway|threshold)\b/i,scene:'Door'},
 {titles:/^(?:two scripts|practice first|concert entry|hall practice|rehearsal plan)$/i,
  evidence:/\b(?:rehearsal|rehearse|actors?|scripts?|performers?|choir|solo)\b/i,scene:'Auditorium'},
 {titles:/^(?:maker workshop|workshop timing|workshop sign)$/i,
  evidence:/\b(?:workshop|session|equipment|instruction)\b/i,scene:'Workshop'},
 {titles:/^(?:station update|bus notice|late bus|bus timing)$/i,
  evidence:/\b(?:bus|train|station|stop)\b/i,scene:'Bus stop'},
 {titles:/^(?:sports report|tryout picks)$/i,
  evidence:/\b(?:players?|coach|team|warm-up)\b/i,scene:'Sports field'},
 {titles:/^(?:library paragraph|library footfall|library hours)$/i,
  evidence:/\b(?:library|reading room)\b/i,scene:'School library'},
];

export function pictureHuntSetting(title: string, message: string) {
 const name = title.trim().replace(/'/g,'’');
 return noticeIllustrations.find(entry => entry.titles.test(name) && entry.evidence.test(message))?.scene;
}
