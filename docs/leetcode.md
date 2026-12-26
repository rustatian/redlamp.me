# LeetCode notebook

The private notebook at `https://redlamp.me/leetcode` supports one parent and one student. Use LeetCode for code runs and submissions. Use this notebook for explanations, saved attempts, learning sets, timed contests, and review reminders.

The notebook server is a Go program in `backend/`. In production, it runs in one Cloud Run container on Google Cloud and keeps its data in Cloud SQL for PostgreSQL 18. A local server also uses PostgreSQL 18. The web client uses React, Node.js 26, and pnpm.

## Local setup

Install these tools:

- Node.js 26 and pnpm 10.34.10.
- Go, the version in `backend/go.mod`.
- Docker, for PostgreSQL.
- golangci-lint 2.15.0, for the Go lint check.

Install the pinned dependencies in the repository root:

```bash
pnpm install --frozen-lockfile
```

Start PostgreSQL 18 in Docker. Cloud SQL and CI use UTF-8 with the PostgreSQL builtin `C.UTF-8` locale, so the local database uses them too.

```bash
docker run -d --name redlamp-backend-test -e POSTGRES_PASSWORD=test -e POSTGRES_INITDB_ARGS="--encoding=UTF8 --locale-provider=builtin --builtin-locale=C.UTF-8" -p 127.0.0.1:54329:5432 postgres:18.7
```

Set the connection string in each shell that runs the server or the checks:

```bash
export TEST_DATABASE_URL='postgres://postgres:test@127.0.0.1:54329/postgres?sslmode=disable'
```

### Start a local server

Build the site. The build copies the public site files from `public/` to `dist/` and writes the notebook assets to `dist/leetcode/assets/`.

```bash
pnpm run build
```

Run the next commands in `backend/`:

```bash
cd backend
```

Apply the migrations:

```bash
go run ./cmd/migrate -database-url "$TEST_DATABASE_URL"
```

The tests make their own schemas in the same database. The local server keeps its data in the schema `public`.

Generate the two accounts in an interactive terminal. Replace the example usernames with two distinct names. The first name is the parent, and the second name is the student. Use 3-40 letters, digits, dots, dashes, or underscores.

```bash
export LEETCODE_ACCOUNTS="$(go run ./cmd/credentials parent-name student-name)"
```

The command writes two generated 24-character passwords to the terminal. Save them in a password manager. Standard output contains only the usernames and the password digests, so the variable gets no password. This digest format requires the generated high-entropy passwords. If the variable does not have two valid accounts, the server starts without sign-in and answers "Аккаунты тетради не настроены."

Start the server:

```bash
PUBLIC_ORIGIN=http://localhost:8787 go run ./cmd/api -listen localhost:8787 -database-url "$TEST_DATABASE_URL" -assets ../dist
```

Open `http://localhost:8787/leetcode`. Use the origin of `PUBLIC_ORIGIN` in the browser, because the server refuses a change from another origin. `PUBLIC_ORIGIN` must be an origin in lower case without a path, for example `https://redlamp.me` or `http://localhost:8787`. If it has another form, the server does not start. For `http://localhost` and `http://127.0.0.1`, the server uses a separate session cookie without the `Secure` attribute.

The server serves the files of `dist/` and does not watch them. Run `pnpm run build` again after a change in `web/`, `shared/`, or `public/`. Restart the server after a change in `backend/`.

A local server enables dictation and the AI tutor when `VERTEX_PROJECT` names a Google Cloud project with Application Default Credentials (`gcloud auth application-default login`). Set `VERTEX_PROJECT` (and optionally `VERTEX_LOCATION`, default `eu`) before you start the server. Without `VERTEX_PROJECT`, dictation answers "Распознавание речи сейчас недоступно. Попробуйте позже." See [AI tutor](#ai-tutor).

## Use the notebook

- Add a LeetCode problem. Paste its URL in **Add a problem**. The notebook fills the number, title, difficulty, and topics from LeetCode. If LeetCode does not answer, enter them yourself.
- As the student, start a draft. A draft can hold one or more approaches. The editor autosaves changed content. On a task of a learning set, use **Отправить**: the server checks the code on hidden tests and accepts the attempt when all tests pass. On another problem, use **Решено** to save the attempt as accepted.
- The understanding of an accepted attempt is automatic: "independent" when the student did not write to the tutor about the problem, else "with help". Both roles can use **Нужно потренироваться**. It sets the understanding "needs practice" and a random review date from 15 to 45 days after today.
- Below **Solution code** of a Python approach, the notebook checks the student's draft code while he types. Ruff and the Python compiler report the problems with their line numbers. **Run tests** runs the code in the browser with Pyodide against the tests of the problem. Each test has 2 seconds. The code is not sent to LeetCode or Codeforces.
- In the code editor, a list of names opens while the student types. It shows the Python keywords, the built-in names, the names that a solution can use without an import, such as `heapq` and `List`, and the names of the code. After a dot, for example `heapq.` or `q.`, [jedi](https://jedi.readthedocs.io/) in the Pyodide worker gives the members. The browser loads jedi on the first completion after a dot. Tab or Enter inserts the selected name. Enter after a name that is typed in full adds a new line. Escape closes the list, and Ctrl+Space opens it. Ctrl+Space without a dot shows the names without jedi.
- Both roles can add up to 20 own tests to a problem in **My tests**. An own test has only the input. **Run tests** runs them after the standard tests.
- A task of a learning set has a reference solution on the server. The reference solution gives the correct answer of each own test. The result of a test shows the correct answer and the answer of the student. The result is green when the two answers are the same and red when they are different. An input outside the constraints of the task gets a note and no check. A problem outside the sets has no reference solution, so its own tests show only the answer of the student.
- A task of a learning set has its standard tests in the set. For another LeetCode problem, the standard tests are the examples of the statement from LeetCode. A problem with a `TreeNode`, a `ListNode` or a class to design has no runner. A Codeforces problem outside the sets has only own tests.
- The notebook records each test run of the student. An approach shows **Tests passed** when its latest run passed all tests and its code did not change after that run. The attempt history shows the same mark for the attempt.
- On **Today**, use **Распределить повторения на 30 дней** in **Пора повторить**. Each accepted non-archived problem gets a random review date from tomorrow to 30 days after today. Two problems get the same date only when there are more than 30 problems. A problem with a review date in this period keeps its date. On the review date, **Today** shows the problem in **Пора повторить**.
- The parent can link learning sets to problems in **Materials**. **Materials** also shows the set chapters that contain the problem.
- A task of a learning set can have an Editorial: its solutions with their explanations and figures. Then the problem page shows **Показать разбор** under the statement. The press opens the panel **Разбор**, and **Скрыть разбор** closes it. Both roles see the button. See [Editorials](#editorials).
- Use **Recall this problem** to practise before revealing saved work. Record the result. Choose the next review date. When revealing saved work, use **Старые попытки** and **Новые попытки** to page through the saved attempts.
- **Today** also shows random recall picks from the library: three problems of the Two Pointers set and two problems from the saved permutations list. The picks change every day. A pick that you recall today leaves the list. The recall page of a pick does not show the summary or the saved work. Use **Start a new attempt** to solve the problem again. If the problem has a draft, the button saves the draft as an attempt and starts a new empty draft. This save does not change the understanding of the problem.
- **Archive problem** moves a problem to **Archived problems** in the library. **Restore problem** returns it.
- As the student, use **Голосовой ввод** (the microphone button) to dictate Russian text into a notes field, the review note, the tutor message, or the problem description. Select the button again to stop. A recording stops after 100 seconds. The notebook puts the text at the cursor, or at the end when you did not select a position in the field. The browser sends recorded WebM audio to the server, which sends it to Vertex AI model `gemini-3.5-transcribe` with Russian language hints and does not store the audio.
- If a save fails, keep the page open. Use **Retry save** or **Copy unsaved work**. Reload recovery is available in the same tab when browser session storage works. Conflicting edits require an explicit choice of the server copy.

## Learning sets

A learning set is a sequence of chapters about one subject. Each chapter has a lesson, a list of problems and a deck of quiz cards. The sets are content in the repository. A deployment publishes them. The **Лекции** page shows the sets as one numbered path in the display order. The rows of the path go left to right and right to left in turn. A narrow window shows one column. Each set on the path shows its group, its accepted problems and its passed quizzes, and links to the set page. The first set of a group shows the group as a heading. A set is finished when all its problems are accepted and all its quizzes are passed. The current set is the first set that is not finished. A finished set, the current set and the later sets have different colours and icons. The page is read-only for both roles.

A set page shows the reading links and the chapters. A chapter row shows the accepted problem count and the quiz status. A chapter page shows the chapter lesson, the problems, the quiz status and a link to the chapter quiz. When the lesson uses earlier chapters, **Перед этой главой:** above the lesson links to them. A lesson can show figures. A figure with more than one step shows **Назад** and **Вперёд**. A hard word, for example "инвариант", has a dotted line at its first use in a lesson, a statement, a summary or a quiz card. Its tip shows on hover, on keyboard focus and after a tap. A problem row shows **Принято** when the library problem has an accepted saved attempt.

Learning explanations use Russian. Algorithm and data-structure names use English, including titles, topics, figures, quiz cards, and reading-link labels. Use the canonical topic names in `shared/topics.ts`. For example, `Hash Table`, `HashTable`, and `Хеш-таблица` refer to one `Hash Table` progress topic. A problem counts once for each topic. The progress count uses accepted saved attempts and excludes archived problems.

Each worked example gives its input sizes and the counts that its argument needs. For each solution, write one line **Время:** and one line **Дополнительная память:** with their variables. State the assumptions for expected or amortized bounds. Do not include input storage and output storage in the additional memory. Each problem note includes **Время:** and **Память:** with its variables and assumptions.

Keep each lesson below 24,000 text characters, including collapsed sections. Keep the main explanation short. Put longer comparisons in `details` elements. The figures are data in `set.go`, outside the lesson HTML. Put their main count and conclusion in the lesson text too, so the tutor also receives them. The tutor allows 90,000 lesson characters for a set and 27,000 characters for a problem chapter and its outline.

For the student, a chapter page shows **Объяснить с ИИ** below the text that is selected in the lesson. Ctrl+Enter or Cmd+Enter does the same. The AI tutor then explains the selected text. When an answer quotes the lesson, **Показать в уроке** marks the passage. A formula of the passage gets no mark. The parent does not see these controls.

The parent can also link a set to a problem. Choose the set in **Materials**. The link opens the set page.

The **Квиз** page shows one deck for each chapter. An attempt answers all cards of one deck, one card at a time. When the student answers a card, the server grades it right away and stores the answer in PostgreSQL (`quiz_rounds`), so the page resumes on the next unanswered card when the student returns or reloads. After each answer, the page shows whether it is right or wrong, the step-by-step reasoning, and, when wrong, the right answer plus the mistake catch in the chosen option or typed answer. An attempt passes with 80 % or more correct answers: 8 cards need 7, 7 cards need 6, 6 cards need 5. After the last card, the page shows all cards with the answer of the student, the right answer, the mistake catch when wrong, and the step-by-step reasoning, whether the attempt passed or failed. After each attempt, passed or failed, the notebook closes the deck for 1 hour. The quiz status is **Пройден** with the best passed result, or **Не пройден**, and the time of the next attempt during the pause. The parent sees all cards of a deck with their options, the right answer, the mistake catches, and the reasoning. A quiz round shows no AI tutor.

A learning set is a Go package in `backend/internal/sets/<name>/`. The model of a set is in `backend/internal/sets/model.go`. To add a set:

1. Create the folder `backend/internal/sets/<name>/`. A Go package name has no dashes, so the folder name can be different from the slug of the set, for example `twopointers` for `two-pointers`. Use lowercase letters, digits, and dashes in the slug.
2. Write `chapter<N>.html` for each chapter as an HTML fragment. The chapter page inserts it without changes. Start with `<p class="lead">` and one sentence. Then write sections that start with `<h2 id="sN">`. Use only these elements: `h2 h3 p ul ol li table caption thead tbody tr th td pre code strong em sup sub blockquote details summary a br figure`, and `<div class="rule">` for a rule. Put a picture as `<figure data-figure="<id>"></figure>` on its own line. Do not use scripts, styles, `style` attributes or event attributes. Write code blocks as `<pre><code class="language-python">`. Write a hint as `<details><summary>Подсказка 1</summary>...</details>`. Give external links `target="_blank" rel="noopener noreferrer"`. Write a formula in LaTeX: `\(...\)` in a line of text and `\[...\]` on its own line. The page renders the formulas with KaTeX. Do not put a tag in a formula, and do not put a formula in `code` or `pre`. In a formula, write `<` as `&lt;` or `\lt`, and write `&` as `&amp;`. Write Russian words only in `\text{...}`. Do not use `\vec`, `\pmb`, `\fcolorbox`, `\oiint`, `\oiiint` or a brace `\{` taller than 3.0em (for example three or more rows or two tall fraction rows), also in `cases`: KaTeX gives them a `style` attribute, and the CSP of the page blocks it. Do not use `\href`, `\url` or `\includegraphics`: KaTeX draws them as red text. Write the costs as plain text, for example O(n log n), because the glossary tips and the cost checks read plain text. The tutor gets the TeX source, and the TeX source counts toward the text limit. The quiz cards, the task notes and the figure strings stay plain text with the signs ≤ ≥ · × −.
3. Write `set.go`. Embed each lesson with `//go:embed chapter<N>.html` in a `string` variable. Export `var Set = sets.LearningSet{...}` with the `Slug`, `Title`, `Group`, `Summary`, `Topics` and `Chapters` of the set, with the chapters in reading order. `Group` is a short Russian name, for example `Основа`. A group name can name the subjects of its sets with Russian words, for example `Окна и очереди`. The **Лекции** page shows it on each set of the group, and as a heading on the first set of the group. Give each chapter a `Title`, a `Summary`, its `Prerequisites`, `Lesson`, `Tasks`, `Cards`, `Links` and `Figures`. `Prerequisites` lists the earlier chapters that the lesson uses, each as the set slug and the chapter number. Do not list the previous chapter of the same set, because the order of the chapters gives it. A content check fails when a prerequisite names a chapter that does not exist, its own chapter, or a later chapter in the display order: a chapter of a later set, or a later chapter of the same set. On each quiz card, `Explain` gives the step-by-step reasoning for the right answer, `OptionExplains` gives the mistake and catch for each wrong option of a `choice` or `code` card (with an empty string at `Answer`), and `CommonMistakes` plus `WrongHint` cover wrong answers of a `short` card. For each task, give the problem `URL` on LeetCode or Codeforces, its `Number`, `Title`, `Difficulty`, `Topics`, `Note` and `Statement`, and the standard tests in `Tests`. A `Statement` has no formulas: write its math with `code`, `sub`, `sup` and the signs ≤ ≥ · ×. Do not change the slug of a published set. The quiz attempts keep the deck as `<set slug>-<chapter number>`.
4. Describe each picture in `Figures` of its chapter, in the order of the placeholders in the lesson. A figure has an ID, a Russian title and one or more frames. A frame has a Russian caption and rows of cells. A row can have a label, marked cells, dimmed cells, pointers under the cells and a window bracket. A row with `Tree: true` draws its cells as a binary tree in `heapq` order: the children of place i are places 2i + 1 and 2i + 2. An empty string is an empty place. A tree row has no pointers and no window. A marked cell is a cell that the step works on. A dimmed cell holds a value that a move removed. Do not show a pointer that is past the end of its row. Say in the caption where that pointer is. Make each frame from a trace of the algorithm on the numbers of the picture.
5. Write `solutions.go`. Export `var References = map[string]sets.Reference{...}` with a reference solution for each task, by task slug. A `call` reference has `Arity` and `Call`, and `Call` returns the value that the tests compare. The arguments and the result of `Call` are Python values of the package `answers`: make the result from a Go number or a Go slice with `sets.Py`. A `stdio` reference has `Stdio`, and `Stdio` returns the standard output. First check the constraints of the statement with the helpers in `backend/internal/sets/constraints.go`, for example `sets.Int`, `sets.Ints` and `sets.NewReader`. A failed check panics with `sets.ErrConstraints` from `backend/internal/sets/reference.go`. The references stay on the server, so the student cannot read them.
6. Write `generators.go`. Export `var Generators = map[string]sets.Generator{...}` with a generator of hidden tests for each task, by task slug. A generator gets a seeded random function and returns 10 to 16 inputs in the test format of the task. Make the input of a call task with `sets.Call`. A set without tasks needs no `solutions.go` and no `generators.go`.
7. In `backend/internal/sets/content/content.go`, import the package. Add its `Set` to `Sets`. The order of `Sets` is the display order. Keep the sets of one group next to each other. Add its `References` to `References` and its `Generators` to `Generators`.
8. Find the hard words in the student text: the summaries, the lessons, the statements, the notes, and the cards (`prompt`, `explain`, `optionExplains`, `commonMistakes`, and `wrongHint`). For each hard word that `shared/glossary.ts` does not have, add an entry. Give the entry a pattern for the word and its forms. Give it a plain Russian tip of one or two short sentences. Add the start of the word to `hardWord` in `web/glossary.test.ts`. Do not add a word that has two meanings in the sets. Use exact English names such as `Array`, `Hash Table`, `Two Pointers`, `Heap (Priority Queue)`, `Queue`, `Deque`, and `Stack`. Use precise names such as `Min-Heap` or `Monotonic Deque` when explaining an implementation. Keep Python API names such as `heapq` and `collections.deque` unchanged. Use "очередь" only for a real line of people.
9. Write the JSON copy of the learning sets again. The web tests and the browser tests read this copy in `backend/internal/sets/settest/sets.json`. Run this command in `backend/`:

   ```bash
   go test ./internal/sets/content/ -run TestSetsEqualTheFile -update
   ```

10. Each chapter has one quiz deck. Add the decks of the new chapters to the expected list of `TestQuizDecks` in `backend/internal/notebook/quiz_test.go`. Increase the deck count in `e2e/quiz.spec.ts`.
11. Write the Editorial of each new task, see [Editorials](#editorials).
12. Run the checks, see [Checks](#checks). In `backend/`, `go test ./...` runs the content checks of `backend/internal/notebook/content_checks_test.go` and `backend/internal/notebook/sets_references_test.go`. They check content identities, prerequisites, problem counts, links, lesson size and format, figure placeholders and indexes, quiz cards, English technical names, problem cost notes, and reference answers. `go test ./...` also runs the checks of the Editorials. `pnpm run test` checks the glossary coverage, and `web/math.test.ts` checks that each formula of a lesson or an Editorial has its pair of delimiters, parses with KaTeX in strict mode, needs no `style` attribute and has no red text. `pnpm run test:browser` checks executable lesson outputs, figures, formulas, and navigation.

The file `backend/internal/sets/settest/references.json` has recorded hidden tests of earlier tasks. A task without recorded hidden tests needs no entry there. When you change the standard tests or the generator of a recorded task, change its entry in this file or remove the entry.

To add a chapter to a published set:

1. Write `chapter<N>.html` for the new chapter. Use the next number after the last chapter.
2. In `set.go` of the set, embed the new lesson and add the chapter at the end of `Chapters`. Add a new chapter only after the last chapter, because the quiz attempts keep the deck as `<set slug>-<chapter number>`. Give the chapter its `Prerequisites`, as in step 3 of the list above.
3. For each new task, add a reference to `References` in `solutions.go` and a generator to `Generators` in `generators.go`.
4. Add the missing hard words, as in step 8 of the list above.
5. Write the Editorial of each new task, as in step 11 of the list above.
6. Write `sets.json` again, add the quiz deck of the new chapter and run the checks, as in steps 9, 10 and 12 of the list above.

## Мясорубка

**Мясорубка** gives the student timed contests on problems from the problem bank (Codeforces and Olympiad shift batches). A contest gives no XP and no badges, see [Levels and badges](#levels-and-badges). Its problems do not go into the library.

- The **Мясорубка** page shows the rating, the best rating, the score and the finish time of the best contest, and the number of finished contests. The table **Законченные контесты** shows the finished contests, newest first: the date, the solved problems of the total, the score, the finish time, the rating change and the rating after the contest. The best contest has the mark **Лучший**. A higher score is better. For the same score, the shorter finish time is better.
- As the student, use **В мясорубку** to start a contest. The window asks "Готов умереть?". **Нет** or Escape closes the window. **Да** opens the setup. The parent sees the page without this button, and the server refuses a start by the parent. While a contest is active, the page shows **Идёт контест** in place of the button. This link opens the active contest.
- The setup shows one button for each topic of the bank. Each press adds a random problem of that topic. A bank problem is eligible when it is not in the library and is not already chosen for this contest. An eligible problem is unseen when no earlier contest included it. The notebook selects unseen problems first. It selects a random free difficulty that has an unseen problem of the topic, with equal chance for each difficulty. Then it selects a random unseen problem of that difficulty. When no free difficulty has an unseen problem of the topic, the notebook selects a random free difficulty with an eligible problem. Then it selects a random eligible problem of that difficulty. The counter **xN** of a topic button shows the number of chosen problems from that topic. A topic button is not available when no difficulty with a free place has an eligible problem of the topic.
- The list of the chosen problems shows the topic, the difficulty and the points of each problem, but not the title. **Убрать** removes a problem and frees its place. **Начать** starts the contest. It needs 1 to 4 problems. **Закрыть** closes the window and discards the choice.

| Difficulty | Rating | Places in a contest | Points |
|---|---|---|---|
| easy | 800 | 1 | 3 |
| medium | 900, 1000, 1100 | 2 | 4 |
| hard | 1200 to 2500 | 1 | 6 |

- A contest lasts exactly 90 minutes from its start. Nothing stops, pauses or extends it. Only one contest is active at a time.
- While a contest is active, the top bar of each notebook page shows the time left as mm:ss and stays on the screen. The clock uses the server time of the response, so a wrong computer clock has no effect. At 00:00, an open contest page or **Мясорубка** page loads again and shows the result.
- The contest page shows the score and the problems with the position, the title, the difficulty, the points, the state and the number of wrong submissions. After the end, it also shows the finish time and the rating change.
- A problem page has two panes. The left pane has the Russian statement and the source attribution (for Codeforces problems: "Источник: Codeforces, набор open-r1/codeforces (CC BY 4.0)", or the problem's `source` field for Olympiad batches). The right pane has the code editor, **Запустить тесты**, **Мои тесты** and the submissions. **Запустить тесты** runs the examples of the statement and the own tests in the browser. An own test shows only the output of the student. The own tests stay only on the page, and the notebook does not save them. The contest pages have no notes, no AI tutor and no AI evaluation.
- The editor saves the code on the server 1.5 seconds after the last change and when the student opens another page of the notebook. A reload keeps the code. The page shows the save state: **Сохранено**, **Сохраняем** or **Не сохранено**.
- **Отправить** checks the code on the hidden tests. The hidden tests are the official tests of the dataset: 5 to 16 for each problem, each input and output at most 4096 bytes. The browser gets the hidden inputs from the server and runs the code on them in Pyodide, with 3 seconds for each test. The run stops at the first timeout or error. Then the browser sends the outputs and the code to the server. The server compares each output with the official answer as a list of words: the spaces and the line breaks between the words have no effect. When the statement lets the answer use any letter case, the comparison also ignores the letter case.
- The verdict shows only the verdict and the number of the failed test. It never shows a hidden input or a hidden answer. The first accepted submission solves the problem, and its code becomes read-only. The server refuses the next submissions of a solved problem.

| Verdict | Cause |
|---|---|
| **Принято** | Each output is the same as the official answer. |
| **Неверный ответ на тесте N** | The output of test N is not the same as the official answer. |
| **Превышено время на тесте N** | Test N runs for more than 3 seconds. |
| **Ошибка выполнения на тесте N** | The code stops with an error on test N. The verdict also shows the error message. |

- At the end, the editor becomes read-only. The server refuses a code save and the start of a check. A check that started before the end continues. A submission in the 60 seconds after the end counts, so a check that starts in the last second also counts. The server keeps no record of the check start for such a submission. The hidden inputs do not change, so a student who has the hidden inputs before the end can get at most 60 more seconds.
- After the end, the problem page shows "Контест закончился." with the link **Результат**, the last code as read-only text, the submissions and, for Codeforces problems, the link **Задача на Codeforces ↗**. When the problem has an Editorial, the button **Показать разбор** shows next to the link. The server sends the Editorial only after the end, see [Editorials](#editorials). The parent sees the contest pages without the runner and cannot change the code.
- When a problem is removed from the bank, its problem page shows "Задача убрана из банка" in place of the statement, and the server refuses its check. A finished contest keeps its result and its rating change.

The score is the sum of the points of the solved problems. The finish time is the time from the start to the latest first accepted submission, plus 5 minutes for each wrong submission before the first accepted submission of a solved problem. Wrong answer, time limit and error verdicts are all wrong submissions. The wrong submissions of an unsolved problem add no time. A contest without a solved problem has the finish time 0, and the pages do not show it.

The rating starts at 800. Each finished contest changes it, in the order of the starts. An active contest does not change it. For each problem of the contest, S is 1 when the problem is solved, else 0. E = 1 / (1 + 10^((R_problem − R) / 400)) is the expected score, with R the rating before the contest and R_problem the rating of the problem. The change is round(32 × Σ(S − E)) over the problems of the contest. The server rounds half away from zero, as Go `math.Round` does. For example, at the rating 800, a contest with a solved problem of rating 800 and an unsolved problem of rating 1200 gives round(32 × ((1 − 0.5) + (0 − 1/11))) = round(13.09) = 13, so the rating becomes 813. The best rating is the highest of 800 and the ratings after the finished contests. The server calculates the rating from the finished contests each time it reads it and does not store it.

### Add a bank batch

The problem bank is the files `backend/internal/bank/problems-NNN.json`. The Go server embeds them and reads them at start, in the order of their names. A file that is not valid JSON stops the start of the server. A deployment publishes the bank. The repository is public, so the hidden tests and their answers are readable on GitHub.

A bank problem has these fields: `slug` (`cf-<contest>-<index>` for Codeforces or `dus<N>-<index>` for Olympiad shifts, with the index in lower case), `title`, `rating`, `topics`, optional `source` (required for non-Codeforces slugs), `statement` (Russian HTML), `ignoreCase`, `examples` and `tests`. `examples` and `tests` are lists of objects with the fields `input` and `output`. The examples are visible. The tests are hidden.

For Codeforces batches, the statements, the examples and the tests come from the Hugging Face dataset [open-r1/codeforces](https://huggingface.co/datasets/open-r1/codeforces), and accepted solutions come from [open-r1/codeforces-submissions](https://huggingface.co/datasets/open-r1/codeforces-submissions) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Each Codeforces contest problem page names the dataset open-r1/codeforces and its license; Olympiad shift batches provide their own `source` attribution instead.

The batch tooling is not in the repository. A new batch must meet these rules:

1. Read the problem list from the method `problemset.problems` of the Codeforces API. Sign the call with the `apiSig` signature of the API. Give the key and the secret to the script only in the environment variables `CF_API_KEY` and `CF_API_SECRET`. Never write them to a file. Use the rating and the tags of the API.
2. Join the list with `open-r1/codeforces` by the contest and the index. The dataset `id` is `<contest>/<index>`.
3. Keep a problem only when it meets all of these conditions:

   - The rating is 800 to 2500 in steps of 100 (general Codeforces batches use 800 to 1200; Olympiad and advanced topic batches can use up to 2500 for hard problems).
   - `generated_checker` is null.
   - `input_mode` is `stdio`.
   - `interaction_format` is empty.
   - The tags do not include `*special` or `interactive`.
   - No learning set has the problem.

   Leave out a problem whose statement allows more than one correct answer or a real-number answer with an allowed error, also when `generated_checker` is null. The problem must also have 5 or more official tests with an input and an output of at most 4096 bytes each. Keep the first 16 such tests, in the order of the dataset. Add a line break to the end of each test input and each example input that has none.
4. Change the Codeforces tags to topic names with this table. Remove the other tags. Leave out a problem without a topic.

   | Codeforces tag | Topic |
   |---|---|
   | `math` | Math |
   | `greedy` | Greedy |
   | `implementation` | Implementation |
   | `brute force` | Brute Force |
   | `constructive algorithms` | Constructive Algorithms |
   | `sortings` | Sorting |
   | `strings` | String |
   | `number theory` | Number Theory |
   | `dp` | Dynamic Programming |
   | `data structures` | Data Structures |
   | `binary search` | Binary Search |
   | `two pointers` | Two Pointers |
   | `games` | Game Theory |
   | `bitmasks` | Bit Manipulation |
   | `geometry` | Geometry |
   | `combinatorics` | Combinatorics |
   | `dfs and similar` | Depth-First Search |
   | `graphs` | Graph Theory |
   | `dsu` | Union Find |
   | `trees` | Tree |
   | `hashing` | Hash Function |
   | `probabilities` | Probability and Statistics |
   | `shortest paths` | Shortest Path |
   | `matrices` | Matrix |
   | `divide and conquer` | Divide and Conquer |
   | `meet-in-the-middle` | Meet-in-the-Middle |

5. Check each problem with a real accepted solution from `open-r1/codeforces-submissions`, with a `programmingLanguage` that starts with `Python 3` or `PyPy 3`. Take the first such submission of the configuration `selected_accepted`. When the problem has none, take the first such submission of the configuration `default` with the verdict `OK`. The submissions are code from the internet, so run them in a container without network, for example `podman run --rm --network none python:3.13-slim`. Run each submission with CPython on the examples and the hidden tests, with 1 second for each test, so the problem is also fast enough for Pyodide in the browser. Compare the outputs with the official answers by the rule of the server. Leave out a problem without such a submission or with a different output. When an output is the same only with a different letter case, keep the problem only when its statement lets the answer use any letter case.
6. Translate the statement into Russian HTML. Codeforces problems keep their English title; Olympiad batches keep their Russian title and set `source`. Use only the elements `h3 p ul ol li table thead tbody tr th td pre code strong em sup sub`, without attributes. Write the description, `<h3>Входные данные</h3>` and `<h3>Выходные данные</h3>`. For each example, write `<h3>Пример N</h3>` with `<p><strong>Входные данные:</strong></p><pre>...</pre><p><strong>Выходные данные:</strong></p><pre>...</pre>`. Write `<h3>Примечание</h3>` when the dataset has a note. Write `<h3>Ограничения</h3>` with a list of the constraints of the input section. Do not write the time limit or the memory limit. In the `pre` elements of the statement, escape `<`, `>` and `&`. Do not use LaTeX: use `code`, `sup`, `sub` and the signs ≤ ≥ · ×. Algorithm and data-structure names stay English. Set `ignoreCase` to true only when the output section lets the answer use any letter case. Copy the `examples` and the `tests` without changes. When the statement allows more than one correct answer, leave out the problem.
7. Write the problems to new files `problems-NNN.json` with the next numbers. Keep each file below 2 MB. Do not change a published problem. To correct a wrong problem, remove it from the bank.
8. Write the Editorial of each new problem, see [Editorials](#editorials).
9. Run the content checks in `backend/`:

   ```bash
   go test ./internal/notebook -run TestBank
   ```

   The checks find these errors:

   - A repeated slug.
   - A slug of a wrong format.
   - A slug of a learning set task.
   - A rating that is not 800 to 2500 in steps of 100.
   - A non-Codeforces problem without a `source`.
   - A problem without topics or with a topic that is not a canonical name.
   - A statement element outside the list or with an attribute.
   - A missing statement section.
   - A `$` of LaTeX.
   - A problem without examples.
   - An example input without a line break at the end.
   - A number of tests that is not 5 to 16.
   - A test input that is longer than 4096 bytes or has no line break at the end.
   - A test answer that is empty or longer than 4096 bytes.

## Полено

**Полено** holds untimed Olympiad tours for calm practice, separate from the **Мясорубка** problem bank. Its problems do not appear in random contest draws, do not change the contest rating, and give no XP or badges.

- The navigation entry **Полено** appears right after **Мясорубка** and opens `/leetcode/poleno`. The page lists each tour with its problems, difficulty tag, topics, solved state, and count of wrong submissions.
- Each problem page (`/leetcode/poleno/<slug>`) reuses shared UI components (`Panes`, `CodeField`, `Runner`, `EditorialPanel`) with **Запустить тесты**, **Мои тесты**, **Отправить**, and **Отправки**, without a timer or rating.
- The button **Показать разбор** is available immediately for both student and parent, including before solving. The code editor stays editable after an accepted submission so the student can refine a solution.
- Code autosaves in PostgreSQL table `poleno_code`, and submissions persist in `poleno_submissions`. The parent role is read-only.
- Tour content lives in `backend/internal/poleno/tours-NNN.json` (embedded by `backend/internal/poleno/poleno.go`). A problem with more than one valid output sets `checker` to a function registered in `backend/internal/poleno/checkers.go`, shared by server grading and `TestEditorialSolutions`. Each problem with a custom checker also registers a browser-side checker in `shared/answers.ts` (for example, `checkGardenerMars`). `web/Poleno.tsx` passes that checker to `Runner` for visible example runs, and `web/answers.test.ts` tests it.
- Every **Полено** problem requires an Editorial in `backend/internal/editorials/<slug>.{html,json}`. Run `go test ./internal/notebook -run TestPoleno`, `go test ./internal/notebook -run TestEditorialContent`, `go test -count=1 -run TestEditorialSolutions ./internal/editorials`, `go test ./internal/poleno/...`, and `go test ./internal/db/...` in `backend/`. The database tests need `TEST_DATABASE_URL`.

## Editorials

An Editorial is the solutions of one problem with their explanations and figures. A learning set task, a bank problem, or a **Полено** problem can have one Editorial. The Editorials are content in the repository. A deployment publishes them.

- The page of a learning set task shows **Показать разбор** under the statement when the task has an Editorial. The panel **Разбор** renders only after the press. Both roles see the button. A problem outside the learning sets shows no button, also when it is a bank problem in the library.
- The page of a contest problem shows **Показать разбор** only after the end of the contest (next to **Задача на Codeforces ↗** for Codeforces problems). The server sends the Editorial of a contest problem only when the contest is not active. No route outside finished contests sends the Editorial of a bank problem, so the student cannot read it before finishing a contest with that problem.
- The page of a **Полено** problem shows **Показать разбор** immediately for both roles, including before solving.
- A submission in the 60 seconds after the end still counts, see [Мясорубка](#мясорубка). A student who has the hidden inputs from a check that started before the end can read the Editorial and send a hand-made submission in these 60 seconds. The web page cannot do this, because each submission starts a new check, and the server refuses a check after the end. The Codeforces link opens at the same time.
- The repository is public, so the Editorials of the bank problems are readable on GitHub, as the hidden tests are.

An Editorial is two files in `backend/internal/editorials/` with the slug of the problem: `<slug>.html` and `<slug>.json`. The Go server embeds them and reads them at start. A file without its pair or a figure file with an unknown field stops the start. To write an Editorial:

1. Write `<slug>.html` as an HTML fragment in a free form. Use the elements of a lesson, see step 2 of [Learning sets](#learning-sets). Start the sections with `<h3>`, for example `<h3>Решение 1. Two Pointers</h3>`. Do not use `h2`: the panel has the heading `<h2>Разбор</h2>`. Write formulas as in a lesson. Do not use `$`, an en dash or an em dash. Keep the text below 12,000 characters. Algorithm and data-structure names stay English, also in the code comments and in the figures.
2. Give a numeric example before each rule. Show why each solution is correct. Give each solution `<strong>Время:</strong>` and `<strong>Дополнительная память:</strong>` with its variables.
3. Write each solution as one complete code block `<pre class="no-run"><code class="language-python">` in the form that the student submits. Each code block must pass the standard tests and the hidden tests. Describe a slow idea only in the text, with its cost. A solution has no run button, because a sample runs with an empty standard input.
4. Write `<slug>.json`: a JSON array of the figures in the order of the placeholders `<figure data-figure="<id>"></figure>`. A figure has the form of a lesson figure, see step 4 of [Learning sets](#learning-sets). An Editorial has at least one figure. A figure ID must be unique in its Editorial. Make each frame with a script that runs the shown code on the input of the figure and records its variables. Do not type a number of a frame by hand.
5. When the text uses a Codeforces tutorial of the dataset open-r1/codeforces, end it with `<p class="small">Разбор основан на разборе задачи с Codeforces из набора open-r1/codeforces (CC BY 4.0).</p>`. A text that does not use a tutorial has no credit line.
6. Add the missing hard words to `shared/glossary.ts` and `web/glossary.test.ts`, as in step 8 of [Learning sets](#learning-sets).
7. Run the checks:

   - `TestEditorialContent` in `backend/internal/notebook/editorial_checks_test.go` checks that each learning set task, each bank problem, and each **Полено** problem has an Editorial, that the slug belongs to one of those sets, the elements and the attributes, the figure placeholders and the figures, the start of each code block, the cost lines, the text length, `$` and the dashes, and the English names.
   - `TestEditorialSolutions` in `backend/internal/editorials/solutions_test.go` runs each solution with `python3` through `web/harness.py`, as the browser runs it. A learning set task gets its standard tests and the hidden tests of the seeds 1 and 4294967295, with the answers of its reference solution. A bank problem gets its examples and its tests, with the official answers. A **Полено** problem gets its examples and its tests, checked with its custom checker in `backend/internal/poleno/checkers.go` when set, or with the official answers otherwise. An error, a wrong answer or more than 3 seconds for one test fails the check.
   - `pnpm run test` checks that each hard word of an Editorial has a glossary tip, and that each formula has its pair of delimiters, parses with KaTeX in strict mode, needs no `style` attribute and has no red text.

## AI tutor

The AI tutor uses Google Cloud Vertex AI with the model `gemini-4-neon` in the `eu` multi-region and thinking level `XHIGH`. On Cloud Run, the container uses Application Default Credentials from the runtime service account `redlamp-api`. The server reads `VERTEX_PROJECT` and `VERTEX_LOCATION` (default `eu`) when it starts. For local runs, sign in with `gcloud auth application-default login` and set `VERTEX_PROJECT`.

Each question of the student goes to Vertex AI under the Google Cloud project of the parent, with the earlier messages of the chat and the context of the open page. This context can contain the problem, the LeetCode or Codeforces statement, the lesson text, and the draft or the newest saved attempt of the student with its notes and code. For a problem in a set chapter, the context also has the lesson text of the first such chapter.

The notebook has no usage cap. The parent sets spend caps or quotas in Google Cloud Billing and IAM.

The tutor gives hints. It does not write the solution, also when the student asks for it. For a new question about how to solve a problem, it asks one guiding question. When the student asks for more help, it names the idea, then gives the key step on a small example, and then names the parts of the function. When the student asks it to check the code, it tells about one bug in each answer and gives a small input that shows the bug. It does not write the corrected code. The rules are in `backend/internal/notebook/tutor-prompt.txt`.

On a problem page with code, **Оценить решение с ИИ** asks the tutor for an evaluation of the code and the notes of the student. The answer ends with a score from 1 to 10. The rules of the evaluation are in `backend/internal/notebook/evaluate-prompt.txt`.

Each problem and set has one chat. The student selects **Спросить ИИ** on these pages. On a screen of 1400 px and wider, the chat panel stays open beside the page, also on the next page. On a smaller screen, the panel opens over the page. Ctrl+Enter or Cmd+Enter sends the message. On a chapter page, the student can also select text in the lesson and choose **Объяснить с ИИ**. See [Learning sets](#learning-sets).

Only the student can read and use the chats. The parent cannot read them, and the pages of the parent show no tutor.

The thinking text of the model can contain the full solution, so it never goes to the browser. The server sends only the text of the answer. While the model thinks, the server sends a sign every 10 seconds, and the panel shows "Репетитор думает." The server stops a request to Vertex AI after 9 minutes.

The notebook keeps a turn only when the answer is complete. When the browser closes the connection, the server still reads the answer to its end and keeps the turn. If an answer stops, the student sends the question again. The tutor shows these errors:

| Code | Cause |
|---|---|
| `setup_required` | The server has no Vertex AI configuration, or Vertex AI refuses the credentials or permissions. |
| `ai_usage_limit` | Vertex AI answers with a rate limit or quota error. |
| `ai_unavailable` | Vertex AI is overloaded or has an error, or the server cannot reach it. |
| `ai_interrupted` | The answer stops before its end, reaches the token limit or takes more than 9 minutes, or the server cannot store the turn. |
| `ai_refused` | The model or safety filter refuses to answer the message. |
| `ai_failed` | Vertex AI refuses the request for another reason. |

## Levels and badges

The notebook uses the Arcade theme. Dark is the default appearance. Use the appearance button in the top bar to change to light and back. The browser keeps the choice.

The top bar shows the level and the progress to the next level. The bar is hidden on screens of 620 px or less. **Today** shows the level, the XP, and the badges.

The notebook calculates XP from saved records. Failed test runs decrease the XP. The XP is never less than 0. Archived problems keep their XP. The notebook records a visit day when the student opens a notebook page or moves to another page.

| Source | XP |
|---|---|
| A problem with an accepted saved attempt, one time for each problem | easy 10, medium 20, hard 40 |
| An accepted problem with a saved attempt or a review with the understanding "independent", one time for each problem | 10 |
| A review, one time for each problem and day | 5 |
| A correct answer in the best passed quiz attempt of each deck | 2 |
| A test run that passed all tests, one time for each problem | 10 |
| A test run with a failed test, at most three runs for each problem and day | -2 |

The correct answers of the earlier quiz, which saved one answer for each card, keep their 2 XP and count for **50 карточек**.

Level L starts at `50 * L * (L - 1)` XP: level 2 at 100 XP, level 3 at 300 XP, level 4 at 600 XP, and level 5 at 1000 XP.

A badge stays earned, except Уровень 5: it shows the current level. The student and the parent see the same badges.

| Badge | Rule |
|---|---|
| First accept | One problem with an accepted saved attempt. |
| 3-day streak | Saved attempts on three consecutive days. The notebook uses UTC dates. |
| First hard | One hard problem with an accepted saved attempt. |
| Ten accepted | Ten problems with an accepted saved attempt. |
| Independent five | Five accepted problems with the understanding "independent". |
| Set cleared | An accepted saved attempt for each problem of one learning set. |
| Неделя без пропусков | Visit days on 7 consecutive days. |
| Месяц без пропусков | Visit days on 30 consecutive days. |
| 25 принятых | 25 problems with an accepted saved attempt. |
| 50 принятых | 50 problems with an accepted saved attempt. |
| 50 карточек | 50 correct answers in the best passed quiz attempts of the decks. |
| Десять повторений | 10 reviews, one for each problem and day. |
| Первая с Codeforces | One Codeforces problem with an accepted saved attempt. |
| С первого раза | The first test run of a problem passed all tests. |
| Два набора | An accepted saved attempt for each problem of two learning sets. |
| Уровень 5 | Level 5, which starts at 1000 XP. |

The hidden tests or **Решено** set the acceptance, and the understanding is automatic. The **Today** counts do not include archived problems, so they can be different from the XP.

## GCP setup

The production infrastructure runs in Google Cloud project `redlamp-me` in `europe-west4`, with Vertex AI in `eu`. Terraform files in `infra/terraform/` define the entire stack and store state in Google Cloud Storage bucket `redlamp-me-tfstate` under prefix `prod`. Route 53 Domains keeps the `.me` domain registration.

| Area | File | Main resources |
|---|---|---|
| Core APIs and artifacts | `infra/terraform/main.tf` | Google APIs, Artifact Registry repository `redlamp` (keeps 3 recent image versions and deletes older images after 24 hours), Secret Manager secret `leetcode-accounts` |
| Network | `infra/terraform/network.tf` | Custom VPC `redlamp-vpc`, Direct VPC Egress subnet `redlamp-run` (`10.10.0.0/26`), runner subnet `redlamp-runner` (`10.10.0.64/26`, `private_ip_google_access = false`), egress deny firewall `redlamp-runner-deny-egress`, Private Service Access `/24` peering for Cloud SQL |
| Database | `infra/terraform/database.tf` | Cloud SQL instance `redlamp-pg18` (`POSTGRES_18`, `db-f1-micro`, `ENTERPRISE`, Private IP only, `ENCRYPTED_ONLY` TLS, `cloudsql.iam_authentication = on`, deletion protection, 35 daily backups, 7-day PITR), IAM DB users `redlamp-migrate@redlamp-me.iam` and `redlamp-api@redlamp-me.iam` |
| IAM and GitHub WIF | `infra/terraform/iam.tf` | Service accounts `redlamp-api`, `redlamp-migrate`, `redlamp-runner` (zero project IAM roles), and `redlamp-deploy`, scoped IAM bindings including `roles/run.invoker` on `redlamp-runner` strictly for `redlamp-api`, Workload Identity Pool `github-actions` / provider `github` limited to `rustatian/redlamp.me` on `refs/heads/main` |
| Compute and edge | `infra/terraform/cloudrun.tf` | Cloud Run service `redlamp-api` (`0` to `5` instances, `600s` timeout, `1` vCPU, `512Mi`, `/ready` and `/live` probes), Cloud Run service `redlamp-runner` (`EXECUTION_ENVIRONMENT_GEN2`, `1` to `3` instances, `max_instance_request_concurrency = 1`, `120s` timeout, `1` vCPU, `1Gi`, `/live` probes, `ALL_TRAFFIC` VPC egress via `redlamp-runner`), Cloud Run job `redlamp-migrate` (`/srv/migrate`), conditional Domain Mappings for `redlamp.me` and `www.redlamp.me` |
| DNS and DNSSEC | `infra/terraform/dns.tf` | Cloud DNS zone `redlamp-me` with DNSSEC (`ecdsap256sha256`, `nsec3`), `TXT` SPF (`v=spf1 -all`), `_dmarc` reject policy, conditional apex `A`/`AAAA` and `www` `CNAME` records |
| Observability | `infra/terraform/observability.tf` | `_Default` log bucket 30-day retention, metric `redlamp_notebook_503`, alert policies for notebook 503 errors and `redlamp-api` and `redlamp-runner` Cloud Run 5xx responses, PLN monthly budget alert (`monthly_budget_pln`, thresholds at 50 %, 90 %, and 100 %) |

The Go container serves both the HTTP API and built `dist/`. It handles `www.redlamp.me` redirects to `https://redlamp.me`, extensionless `.html` routes, custom `404.html`, `Cache-Control`, runtime-hashed `'self'` CSP, `/live`, `/ready` (with startup retry over Direct VPC Egress), `X-Forwarded-For` rate limiting (10 sign-in attempts per 60 seconds), and structured JSON logging via `slog`.

The Cloud Run service receives `CLOUDSQL_INSTANCE`, `CLOUDSQL_USER`, `CLOUDSQL_DATABASE`, `PUBLIC_ORIGIN`, `VERTEX_PROJECT`, `VERTEX_LOCATION`, and `LEETCODE_ACCOUNTS` (mounted from Secret Manager version `latest`). The migration job `redlamp-migrate` connects with IAM user `redlamp-migrate@redlamp-me.iam`, applies embedded SQL files from `backend/migrations/`, and uses `CLOUDSQL_APP_ROLE` to grant DML-only privileges to `redlamp-api@redlamp-me.iam` while revoking access to `schema_migrations`.

### Secrets

The accounts secret lives in Secret Manager secret `leetcode-accounts`. Run `go run ./cmd/credentials` in `backend/` inside an interactive terminal so passwords print only to the terminal while JSON flows to standard output:

```bash
go run ./cmd/credentials parent-name student-name | gcloud secrets versions add leetcode-accounts --project=redlamp-me --data-file=-
```

Save the generated passwords in a password manager. Because `redlamp-api` reads `LEETCODE_ACCOUNTS` from Secret Manager version `latest` when a container starts, create a new revision after changing the secret so active instances reload it.

### First deploy

The repository is public, so `alert_email` stays empty and `billing_account` has no default in versioned Terraform configuration; pass them at apply time via `-var`, `TF_VAR_*`, or a local gitignored `*.tfvars` file. Provision a new environment in this order:

1. Create the Terraform state bucket `redlamp-me-tfstate` in `europe-west4` with uniform bucket-level access and object versioning enabled.
2. Initialize Terraform with `terraform -chdir=infra/terraform init`. Apply Artifact Registry, Secret Manager, network, IAM, DNS, and Cloud SQL first (or bootstrap the `leetcode-accounts` secret version and initial container image before creating `redlamp-api` and `redlamp-migrate`).
3. Populate Secret Manager secret `leetcode-accounts` as shown in [Secrets](#secrets).
4. Build and push the first container images from the repository root using [Dockerfile](../Dockerfile) to `europe-west4-docker.pkg.dev/redlamp-me/redlamp/app:latest` and [runner/Dockerfile](../runner/Dockerfile) to `europe-west4-docker.pkg.dev/redlamp-me/redlamp/runner:latest` (or pass `-var container_image=...` and `-var runner_container_image=...` by digest).
5. Connect to Cloud SQL instance `redlamp-pg18` as administrator through the Cloud SQL Auth Proxy and create the database with the PostgreSQL builtin `C.UTF-8` locale owned by `redlamp-migrate@redlamp-me.iam`:

   ```sql
   CREATE DATABASE redlamp WITH ENCODING = 'UTF8' LOCALE_PROVIDER = 'builtin' BUILTIN_LOCALE = 'C.UTF-8';
   ALTER DATABASE redlamp OWNER TO "redlamp-migrate@redlamp-me.iam";
   ```

6. Run full `terraform -chdir=infra/terraform apply` with `billing_account` and `alert_email` set, then run `gcloud run jobs execute redlamp-migrate --project=redlamp-me --region=europe-west4 --wait` so the migration job applies the baseline schema and `redlamp-api` role grants.
7. Verify `redlamp.me` domain ownership in Google Search Console for the deploying Google account, then apply Terraform with `-var enable_domain_mapping=true` to create the Cloud Run Domain Mappings and the corresponding `A`, `AAAA`, and `CNAME` records in Cloud DNS.
8. Before switching `.me` name servers at Route 53 Domains, disassociate any previous registrar DS record and wait for its TTL to expire so validating resolvers do not return `SERVFAIL`. Then update `.me` name servers at Route 53 Domains to `dns_name_servers` from Terraform output.
9. When Google-managed TLS certificates for `redlamp.me` and `www.redlamp.me` become active, read the KSK public key or DS record from Cloud DNS zone `redlamp-me`, register it at Route 53 Domains (`aws route53domains associate-delegation-signer-to-domain --region us-east-1 ...`), and confirm `dig +dnssec redlamp.me` returns the `ad` flag.

## Releases

The sidebar shows the version from `package.json`. The versions follow [Semantic Versioning](https://semver.org/). Increase the version in `package.json` in the pull request that changes the notebook. A feature increases the minor version. A fix increases the patch version.

After [First deploy](#first-deploy), a push to `main` (excluding docs-only and Terraform-only changes) or a manual `workflow_dispatch` runs `.github/workflows/deploy.yml` in concurrency group `deploy-prod` (`cancel-in-progress: false`), so two pushes deploy in order without overtaking each other:

1. The workflow calls `.github/workflows/backend.yml` and `.github/workflows/checks.yml`, and runs the `deploy` job only when both pass.
2. The `deploy` job authenticates to Google Cloud via OIDC Workload Identity Federation as `redlamp-deploy@redlamp-me.iam.gserviceaccount.com`.
3. It builds the multi-stage distroless image from [Dockerfile](../Dockerfile) and pushes it to Artifact Registry (`europe-west4-docker.pkg.dev/redlamp-me/redlamp/app:<sha>`), and builds the Fedora 45 runner image from [runner/Dockerfile](../runner/Dockerfile) and pushes it to Artifact Registry (`europe-west4-docker.pkg.dev/redlamp-me/redlamp/runner:<sha>` and `:latest`).
4. It updates Cloud Run job `redlamp-migrate` to that exact pushed digest and runs `gcloud run jobs execute redlamp-migrate --wait`. The migrations in `backend/migrations/` run before new application traffic starts.
5. It updates Cloud Run service `redlamp-api` to the exact same digest, updates Cloud Run service `redlamp-runner` to the pushed runner digest when the service is provisioned, and verifies HTTP 200 responses from `redlamp-api` `/live` and `/ready`.

After a deploy, check sign-in, sign-out, and a normal draft save on `https://redlamp.me/leetcode`. Server logs appear as structured JSON in Cloud Logging for service `redlamp-api`.

## Credential rotation

Generate new credentials for both accounts and add a new Secret Manager version. Run this command in `backend/`, in an interactive terminal, with the intended usernames:

```bash
go run ./cmd/credentials parent-name student-name | gcloud secrets versions add leetcode-accounts --project=redlamp-me --data-file=-
```

Save the new passwords that the command shows on the terminal. Changing an account username or password digest invalidates its existing sessions. Force a new Cloud Run revision so running containers load the new `latest` secret version immediately:

```bash
gcloud run services update redlamp-api --project=redlamp-me --region=europe-west4 --update-labels="secret-rotated=$(date -u +%Y%m%d%H%M%S)"
```

For a local server, set `LEETCODE_ACCOUNTS` to the standard output of `go run ./cmd/credentials parent-name student-name`, as in [Local setup](#local-setup), and restart the server.

## Backup and recovery

Cloud SQL instance `redlamp-pg18` takes automated daily backups starting at `03:00` UTC, keeps 35 backups, enables 7-day point-in-time recovery (PITR) via transaction logs, and enforces `deletion_protection` in both Terraform and Cloud SQL.

Restore either by cloning `redlamp-pg18` to a target timestamp (`gcloud sql instances clone`) or restoring an automated backup to a replacement Cloud SQL instance, verify row counts and application health, and rotate both notebook accounts after recovery to invalidate restored sessions.

## Checks

The Go tests and the browser tests use the local PostgreSQL and fixed test credentials. They do not use production data. Set `TEST_DATABASE_URL` first, see [Local setup](#local-setup).

Run the web checks in the repository root:

```bash
pnpm run lint
```

```bash
pnpm run typecheck
```

```bash
pnpm run test
```

`pnpm run test` builds the site, runs the desktop asset unit tests in `backend/internal/site/`, and then runs the Vitest tests in `web/`, `shared/`, and `scripts/` (the `scripts/` runner helper test requires Python 3.12+ on `PATH` or `RUNNER_PYTHON`).

Run the unified content checks (requires Python 3.14 on `PATH`) from the repository root:

```bash
pnpm run check:content
```

`pnpm run check:content` validates all schemas, Markdown ASTs, KaTeX CSP safety, glossary coverage, and runs Python 3.14 against all 508 problems, editorial blocks, custom checkers, and negative constraint fixtures.

Run Terraform formatting and validation checks from the repository root:

```bash
terraform -chdir=infra/terraform fmt -check -recursive
```

```bash
terraform -chdir=infra/terraform init -backend=false && terraform -chdir=infra/terraform validate
```

Run the Go checks in `backend/`:

```bash
go vet ./...
```

```bash
go test ./...
```

```bash
golangci-lint run ./...
```

Without `TEST_DATABASE_URL`, `go test` skips the database tests. When the variable `CI` is set, a missing `TEST_DATABASE_URL` fails them.

`TestEditorialSolutions` runs the Editorial solutions with `python3`. Use Python 3.14, the version of Pyodide 314.0.8 in the browser. Without `python3` the check skips, and with the variable `CI` it fails. To run only this check:

```bash
go test -count=1 -run TestEditorialSolutions ./internal/editorials
```

Run the browser tests in the repository root. Install Chromium for Playwright one time:

```bash
pnpm exec playwright install chromium
```

Then run the tests:

```bash
pnpm run test:browser
```

`pnpm run test:browser` builds the site, builds the Go commands `api` and `migrate` to `.playwright/bin/`, and runs the Playwright tests in Chromium. Each test starts its own Go server with a new schema in the database of `TEST_DATABASE_URL`. These servers have no tutor key and no speech service, and they cannot reach leetcode.com. The report is in `.playwright/report/`. The results, with the screenshots of failed tests, are in `.playwright/results/`.

The workflow `Checks` runs the web checks in the job `checks`, the content verification in the job `content`, the Fedora 45 runner sandbox tests in the job `runner`, and the browser tests in the job `browser` on each pull request and when called by `Deploy`. The workflow `Backend` runs on a pull request when a change touches `backend/`, `shared/answers.cases.json`, `web/harness.py`, or the workflow file, and when called by `Deploy`. The job `go` runs the Go checks with `-skip TestEditorialSolutions`, and the job `editorials` runs `TestEditorialSolutions` with Python 3.14. The workflow `Terraform` runs `terraform fmt -check -recursive` and `terraform validate` when a change touches `infra/terraform/` or the workflow file.

The notebook assets in `/leetcode/assets/` are public. The server checks the session before it serves notebook data, lessons, or the application shell.
