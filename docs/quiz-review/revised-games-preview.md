# Reviewed gamified quiz bank

Open a module from the teacher or administrator preview, then choose **Quiz Preview**. Select a game and difficulty. Single-mode rounds draw five questions. Full Quest Mix draws ten, with two from each game and ten distinct exercise targets. The preview simulates scores without writing XP, coins, or progress. The published student game uses the same reviewed items through server grading. Mobile and classroom interface previews can still compare with the previous source-linked bank by clearing the review checkbox.

New student rounds contain five questions per individual game and ten for Full Quest Mix. The latter chooses two prompts per mode and ten distinct learning targets. Server scoring uses the actual round length. The game completion and perfect-score coin bonuses apply to ten-question rounds.

The [coverage report](./revised-quiz-coverage.csv) lists all **1,908** combinations across Grades 7–10. All **106 modules** passed all **18** rounds with eight seeded shuffles per round. The audit produced **15,264** sessions with zero PDF evidence mismatches. It checks PDF identity and evidence, valid answer choices, crossword lengths, unique question IDs, and the mode and target mix.

The revised bank contains original practice scenarios tied to the corresponding module competencies. Picture & Concept Hunt uses charts, timelines, document cards, dialogue panels, and diagrams. Where a lesson involves listening or viewing, standalone examples include a transcript or description for review. These examples can be used without a separate stream or download. Spelling a sound or reading a transcript assesses interpretation or recognition and is a different activity from oral performance.

Automated coverage measures whether each round can be generated with the intended number of distinct questions. A source match shows which lesson concept informed an exercise. Readability, distractor quality, and difficulty calibration still benefit from classroom review.

## Teaching references

- [British Council on modals of permission and obligation](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/modals-permission-obligation)
- [Cambridge English Grammar Today on wh-questions](https://dictionary.cambridge.org/grammar/british-grammar/wh)
- [University of Waterloo Centre for Teaching Excellence on concept tests](https://uwaterloo.ca/centre-for-teaching-excellence/catalogs/tip-sheets/peer-instruction-and-concept-tests)

## Reproduce the audit

Use the official module PDFs and their extracted page JSON files.

```sh
node --import tsx scripts/audit-revised-quiz.ts /path/to/extracted-pdf-pages
npm run lint
npm run build
```
