<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/hero-dark.svg">
    <img alt="LingoQuest journey from studying an English lesson to playing a quiz and restoring an island bridge" src="assets/hero-light.svg" width="838">
  </picture>
</p>

<h1 align="center">LingoQuest</h1>

<p align="center"><a href="https://www.lingoquest.space/">Visit LingoQuest</a> · <a href="#see-an-analogy">See an analogy</a></p>

**LingoQuest is an English learning platform for Grades 7–10.** Students in the DepEd Schools Division of Davao Oriental explore an island map, study lessons, and complete quiz quests to restore bridges. Teachers use their classroom dashboards to follow assigned learners’ progress.

Anyone can explore the public island map. Students need a class code from their English teacher to register.

## See an analogy

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/analogy-dark.svg">
  <img alt="An analogy compares night and day with happy and sad, two pairs of opposites" src="assets/readme/analogy-light.svg">
</picture>

In the Grade 7 Analogy module, night is to day as happy is to sad. Both pairs show opposites. A Picture &amp; Concept Hunt item asks learners to match the relationship shown by the example.

## What you can do

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/features-dark.svg">
  <img alt="Writing Lab lets a learner review feedback and plan a revision" src="assets/readme/features-light.svg">
</picture>

- **Study an English lesson.** Read worked examples and view illustrations or optional explainers where provided.
- **Practice with quiz games.** Use visual clues in Picture &amp; Concept Hunt, solve a Crossword, or combine modes in Full Quest Mix.
- **Revise in Writing Lab.** Check a draft and use the feedback to decide what to revise.
- **Follow your progress.** See completed modules and restored bridges in My Progress.

## How a quest works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/quest-dark.svg">
  <img alt="The quiz unlocks after a learner marks the lesson complete" src="assets/readme/quest-light.svg">
</picture>

1. Open Island Quests and choose an available lesson for your grade and quarter.
2. Read the lesson and mark it complete to unlock its quiz.
3. Choose a game mode and difficulty. Pass the quiz to restore the module’s bridge and open the next stop.

## Development checks

Run the TypeScript check and build before sharing changes.

```sh
npm run lint
npm run build
node --import tsx --test tests/registration-identity.test.tsx tests/picture-hunt-board.test.tsx tests/groq-grammar.test.ts
```

The web app uses React and Vite, with Supabase for authentication and data.

## Maintainer guides

- [Email-code sign-in](docs/auth/email-code-setup.md)
- [Writing Lab grammar checker](docs/groq-grammar-setup.md)
- [Monthly report exports](docs/reports/monthly-report-exports.md)
- [Lesson narration](docs/voice-style-guide.md)

## Credits and license

The original lesson illustrations include the Kuya Banog Philippine eagle mascot and scenes inspired by Pujada Bay, San Victor Island, Mount Hamiguitan, Dahican Beach, and Aliwagwag Falls. The app uses Motion and Lucide React alongside the browser’s Web Speech and Web Audio APIs.

See [third-party notices](THIRD_PARTY_NOTICES). The repository does not declare a project-wide license.
