export type GuideView = 'TEACHER' | 'STUDENT_DASHBOARD' | 'MAP' | 'PROGRESS' | 'WRITING' | 'MARKET';
export type TourRole = 'student' | 'teacher' | 'division' | 'principal';
type Step = { title: string; body: string; target: string; view?: GuideView; clip?: string; speech?: string };

const studentSteps: Step[] = [
  { title: 'Find your next lesson', body: 'Select Start learning or Continue learning to open your next lesson. If you see Open Island Quests, use it to browse lessons for your grade.', target: 'home', view: 'STUDENT_DASHBOARD', clip: 'student-home-guide', speech: 'Open your next lesson or browse Island Quests.' },
  { title: 'Explore Island Quests', body: 'Each island represents a school quarter. Use the map to find the modules for your grade.', target: 'islands', view: 'MAP' },
  { title: 'Open a lesson', body: 'Click the outlined Lesson button to open a module. Read Concepts & Rules and look through the illustrated examples.', target: 'lesson', view: 'MAP' },
  { title: 'From lesson to quiz', body: 'After reviewing the examples, select Mark lesson as complete, then Start quiz. If you already completed the lesson, select Continue to quiz.', target: 'quiz', view: 'MAP', clip: 'student-start-quiz-guide', speech: 'Mark the lesson complete, then select Start Quiz.' },
  { title: 'Check My Progress', body: 'Use these tabs to see your progress or badges. The Grade Activity Board is optional and your entry starts hidden.', target: 'progress', view: 'PROGRESS' },
  { title: 'Practise in Writing Lab', body: 'Write a draft here. Choose local or optional AI grammar checking and review the suggestions before using them.', target: 'writing', view: 'WRITING' },
  { title: 'Visit Quest Market', body: 'See your Quest Coins and browse the available items. Open an item only when you’re ready to review its cost.', target: 'market', view: 'MARKET' },
];

const teacherSteps: Step[] = [
  { title: 'Find your class code', body: 'Use the outlined Copy button to copy the code you share with your class. Students enter it when they register.', target: 'class-code' },
  { title: 'Open the active roster', body: 'Click Active Roster to see your assigned learners and filter the list by grade.', target: 'roster' },
  { title: 'Review student applications', body: 'Click Review Enrolled Students to see applications. You can look through the queue and review the submitted details before making a decision.', target: 'review' },
  { title: 'Follow class progress', body: 'Click Class Performance Analytics to review your learners’ progress and see where they may need help.', target: 'analytics' },
  { title: 'Find your modules and answer keys', body: 'Open Modules & Quiz Answer Keys to find materials by grade and quarter. Quiz answer keys are available for the grades your principal assigned to you.', target: 'modules', clip: 'teacher-assigned-modules-guide', speech: 'Answer keys are available for your assigned grades.' },
  { title: 'Manage your account', body: 'Open Account Settings to edit your profile, update your recovery email, or change your password.', target: 'teacher-account-settings', speech: 'Open Account Settings to update recovery details.' },
  { title: 'Preview the island map', body: 'Click Class Archipelago Map to see how modules are arranged. Open the map preview to explore the islands your learners will see.', target: 'class-map' },
];

const principalSteps: Step[] = [
  { title: 'Principal dashboard', body: 'This dashboard shows the school the division assigned to you.', target: 'principal-welcome' },
  { title: 'Review teacher applications', body: 'Check the teacher’s identity and school before approving or declining. Approved teachers can use their class code to enroll students.', target: 'principal-applications' },
  { title: 'Assign teachers to classes', body: 'Open Teachers & Classes to assign grades or transfer a class to another approved teacher at your school. You can also review enrollment counts here.', target: 'principal-staff', clip: 'principal-teaching-assignments-guide', speech: 'Use Teachers and Classes to assign or transfer classes.' },
  { title: 'Generate monthly reports', body: 'Choose a month and grade to view or export a school summary. Small-group activity totals are withheld.', target: 'principal-reports' },
  { title: 'Plan the next school year', body: 'Open School Year to prepare the next year’s classes and review learner placements before activating the rollover.', target: 'principal-school-year', speech: 'Use School Year to prepare next year’s classes.' },
  { title: 'Manage your account', body: 'Open Account Settings to edit your profile, update your recovery email, or change your password.', target: 'principal-account-settings', speech: 'Open Account Settings to manage recovery details.' },
];

const divisionSteps: Step[] = [
  { title: 'Division administration', body: 'Welcome to division administration. This tour is for Department of Education Schools Division staff and heads. Follow the highlighted controls to explore your authorized oversight responsibilities.', target: 'division-welcome' },
  { title: 'Manage participating schools', body: 'Select a school to approve participation, review principal applications, and make school assignments.', target: 'division-schools' },
  { title: 'Review division reports', body: 'Open Reports & Analytics to see division-wide activity summaries and generate monthly reports.', target: 'division-reports', speech: 'Open Reports and Analytics for division summaries.' },
  { title: 'Review accounts', body: 'Open Account Directory to find accounts by name or school. Check identity and status carefully before taking an account action.', target: 'admin-accounts' },
  { title: 'Review authorized learner records', body: 'Open Authorized Learner Records to view individual records covered by an active access grant. Use Reports & Analytics for division-wide summaries.', target: 'admin-rosters', clip: 'division-learner-records-guide', speech: 'Open Authorized Learner Records for approved access.' },
  { title: 'Browse curriculum', body: 'Open Module Manager to find curriculum material by grade and quarter. Review the lesson and quiz details carefully before saving changes.', target: 'admin-modules' },
  { title: 'Review curriculum summaries', body: 'Open Curriculum Bottlenecks and Analytics to review curriculum summaries and identify areas that may need support.', target: 'admin-analytics' },
  { title: 'Explore the map', body: 'Open Division Archipelago Map to explore the grade and quarter layout that learners use.', target: 'admin-map' },
  { title: 'Review division activity', body: 'Open Division Activity Log to review recorded administrative actions. Use the available filters to find the activity you need to check.', target: 'admin-audit', clip: 'division-activity-log-guide', speech: 'Review changes in the Division Activity Log.' },
  { title: 'Review feedback', body: 'Open Feedback and Bug Reports to review messages and reported problems. Follow up through the available controls, then return to your dashboard whenever you need this guide again.', target: 'admin-feedback' },
];

export const dashboardTours = {
  student: studentSteps,
  teacher: teacherSteps,
  principal: principalSteps,
  division: divisionSteps,
} satisfies Record<TourRole, Step[]>;

export function getTourNarration(role: TourRole, index: number, view: string) {
  const step = dashboardTours[role][index];
  if (step.target === 'quiz' && view === 'MAP') {
    return {
      clip: 'quiz-map',
      text: 'Open the outlined lesson to see where the quiz starts. You can also use Next to continue the tour.',
    };
  }
  if (step.target === 'lesson' && view === 'LESSON_QUIZ') {
    return {
      clip: 'lesson-open',
      text: 'You’re in the lesson. Start with Concepts & Rules, then explore its examples. Select Next to see where the quiz starts.',
    };
  }
  if (index === 0 && role === 'teacher') {
    return {
      clip: step.target,
      text: 'Welcome! Let’s start with your class code. Tap Copy, then share the code with your students. They’ll enter it when they register so they can join your class.',
    };
  }
  return { clip: step.clip ?? step.target, text: step.body, speech: step.speech };
}
