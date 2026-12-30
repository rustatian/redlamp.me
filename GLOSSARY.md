# Learning notebook

The notebook helps one student practise programming problems with a parent's guidance.

## Language

### Problems and library

**Problem**:
A programming exercise from LeetCode or Codeforces. A chapter or the library can contain a problem.
_Avoid_: Task, assignment.

**Library**:
The collection of problems added to the notebook, together with their work history and progress. A chapter can include problems that are not yet in the library.

### Learning material

**Learning set**:
An ordered sequence of chapters about one subject, available through **Лекции**.
_Avoid_: Lesson.

**Set group**:
A heading on the **Лекции** path at the first learning set of one group. The sets of a group are next to each other in the display order.
_Avoid_: Category, section.

**Chapter**:
A unit within a learning set that contains a lesson, problems, reading links, and a quiz deck.
_Avoid_: Lesson, learning set.

**Lesson**:
The teaching text and figures within a chapter.
_Avoid_: Chapter, learning set.

**Prerequisite**:
An earlier chapter that a lesson uses. The chapter page links to it under «Перед этой главой:» above the lesson. The previous chapter of the same set is not a prerequisite, because the chapter order gives it.
_Avoid_: Dependency, requirement.

**Editorial**:
The solutions of one problem with their explanations and figures. A learning set task, a bank problem, or a **Полено** problem can have an Editorial. The page of a learning set task shows it after the press of **Показать разбор**. The page of a contest problem shows it only after the end of the contest. The page of a **Полено** problem lets the student and the parent open it at any time.
_Avoid_: Tutorial, solution.

**Quiz card**:
One question in a chapter's quiz, with an expected answer and an explanation.
_Avoid_: Problem.

**Quiz deck**:
The collection of quiz cards for one chapter.
_Avoid_: Learning set.

**Quiz attempt**:
One complete set of the student's answers to a quiz deck, with a score and a pass result. A quiz attempt passes when at least 80 percent of its answers are correct.
_Avoid_: Problem attempt, test run.

### Work and results

**Attempt**:
The student's work on one problem, with notes and one or more approaches. An attempt can be a draft or a saved attempt.
_Avoid_: Test run, quiz attempt.

**Draft**:
An editable attempt whose changes are saved as the student works. Each problem has at most one draft.
_Avoid_: Unsaved attempt.

**Saved attempt**:
A finalized attempt kept in the problem's work history, with fixed content. Saving an attempt and accepting it are separate outcomes.
_Avoid_: Draft save, accepted attempt.

**Approach**:
One solution method within an attempt, with its reasoning and code.
_Avoid_: Attempt.

**Accepted attempt**:
A saved attempt recorded as a successful solution in the notebook. Acceptance is separate from current understanding.
_Avoid_: Solved problem.

**Solved problem**:
A problem with at least one accepted attempt. It stays solved when the student needs more practice.
_Avoid_: Mastered problem.

**Understanding**:
The recorded assessment for a problem or an attempt: needs practice, with help, or independent. A problem's current understanding can change while it stays solved.
_Avoid_: Acceptance.

**Test run**:
A practice execution of one approach against the problem's standard and own tests. Its result is separate from attempt acceptance.
_Avoid_: Acceptance check.

**Acceptance check**:
The hidden-test evaluation of an attempt for a problem in a learning set. A successful check accepts the attempt.
_Avoid_: Test run.

### Recall and tutor

**Recall**:
Practice on a problem before revealing saved work, followed by a recorded understanding assessment. Recall updates the problem's understanding and optional next recall date.
_Avoid_: Review without context.

**Tutor chat**:
The student's private conversation with the AI tutor about one problem or one learning set. Chapters in the same learning set share that set's tutor chat.
_Avoid_: Parent discussion.

### Contests

**Contest**:
A round of 1 to 4 problems from the problem bank in **Мясорубка**. A contest lasts exactly 90 minutes from its start, and only the end of the time ends it. At most one contest is active at a time. A contest gives no XP and no badges.

**Contest problem**:
One bank problem in a contest, with its position, the topic of its pick, its difficulty, its points and the last code of the student. A contest problem does not go into the library. A bank problem can appear in more than one contest, at most once in the same contest.

**Problem bank**:
The contest problems rated 800 to 2500 with Russian statements, visible examples and 5 to 16 hidden tests, from which a contest takes its problems. The bank is repository content.

**Contest submission**:
A check of the code of a contest problem on its hidden tests, with the verdict and the number of the failed test. The first accepted contest submission solves the contest problem.
_Avoid_: Submission, test run.

**Contest rating**:
The rating of the student from the finished contests. It starts at 800. Each finished contest changes it by round(32 × Σ(S − E)), where S is 1 for a solved problem, else 0, and E is the expected score from the problem rating and the rating before the contest.
_Avoid_: XP, level.

### Полено

**Полено**:
The untimed practice section of Olympiad tours located after **Мясорубка**. A student opens any problem directly, saves code, submits against hidden tests, and opens its **Editorial** at any time. Problems in **Полено** do not affect contest rating, XP, or the library.

**Топка**:
The self-sufficient Olympiad lecture track inside **Полено**, organized in sub-tab **Топка** (`/leetcode/poleno/topka`). Each set follows the prerequisite and trainer pattern with informal Russian explanations, quizzes, and linked Olympiad problems from **Полено**. Progress in **Топка** does not affect **Сегодня**, **Лекции**, **Квиз**, XP, levels, or badges.
