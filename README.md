# Math Hub

Free, kid-friendly math games, projects, and daily puzzles for Kindergarten through 5th grade.
Built with plain **HTML, CSS, and JavaScript**. There is no framework and no build step.

## What's inside

There is no log in and no sign up. The site opens on the **homepage**. On the first visit, students tap their grade (K–5), and everything is then picked for that grade.
Their grade sits in the header corner, and they can change it from there at any time.
The grade and all progress are saved **in this browser only** (localStorage). A different browser or device starts fresh.

| Section | What students do |
| --- | --- |
| **Games** | Choose a topic from their grade → **Learn**, **Practice**, or **Apply**. **Kindergarten** and **Grades 3, 4 and 5** have full game worlds (see below). |
| **Project Ideas** | Choose a topic from the drop-down menu → that topic's hands-on project, with a picture (or worked example) of the finished project |
| **Puzzles** | One puzzle a day, with a random type: **Sudoku**, **Cage Math** (KenKen-style), **Nonogram**, or a **Math Puzzle**, sized for their grade. They can also play any type any time, or go back to the last 14 days. Their best (fastest) time for each type is saved. |

### Game worlds

Kindergarten and Grades 3, 4 and 5 get a game world instead of the plain topic list. Navigation stays the same: grade → topic → Learn / Practice / Apply.

| | Kindergarten (`js/kgames/`, `css/kgames.css`) | Grade 5 (`js/g5games/`, `css/g5games.css`) |
| --- | --- | --- |
| Look | Bright islands, a friendly animal companion, big buttons, optional read-aloud | Dark "mission control" frames: labs, space, vaults, escape rooms |
| Learn | One interactive lesson per topic | One lesson in 4 parts per topic, with models you control |
| Practice | 3 levels | 5 levels (Foundations → Mastery); difficulty adapts as you play |
| Apply | 3 missions | 3 missions (Standard, Advanced, Expert) |
| Help | Gentle hints | First miss: a hint. Second miss: a worked explanation and the answer |
| Rewards | Stars, coins, badges, a companion and hats from the shop | XP and levels, stars, coins, 16 topic achievements, avatar locker and shop, companion |

Activities unlock in order: each practice level or mission opens once the one before it has stars. Rewards are earned only by playing. There is no real money, no ads and no timers that affect stars (Grade 5's checkout timer is optional and only for fun).

Grades 1 to 4 use the Grade 5 engine, rewards and hub, each with its own worlds, achievements, save and look:

| | Grade 4 (`js/g4games/`, `css/g4games.css`) | Grade 3 (`js/g3games/`, `css/g3games.css`) |
| --- | --- | --- |
| Topics | 14 worlds, from Number City to the Detective Agency | 12 worlds, from the Multiplication Garden to the Data Detective Agency |
| Look | Sunny "explorer" scenes | Warm "storybook garden" scenes |
| Kit | Place-value charts, fraction circles, hundred grids, arrays, angles and protractors, grid paper | Clocks you set, scaled bar and picture graphs, a paint-the-squares grid, beakers, scales, rulers in quarter inches, a dot grid for drawing shapes |
| Practice and Apply | 5 levels; 3 missions that build a scene (a city, a kingdom, a laser maze…) | 5 levels; 3 missions that build a scene (a theme park, a farm, a carnival…) |

| | Grade 2 (`js/g2games/`, `css/g2games.css`) | Grade 1 (`js/g1games/`, `css/g1games.css`) |
| --- | --- | --- |
| Topics | 12 worlds, from Number Adventure Island to the Data Discovery Center | 11 worlds, from the Number Jungle to the Animal Survey Center |
| Look | Bright "toy box" blocks | Soft "sticker book" sky and grass, extra-large text and buttons |
| Kit | Base-ten blocks and a place-value mat with trading, coins and bills with a purse, 3D shapes you can turn, rulers in inches and centimeters | A tappable 120 chart, ten frames, number bonds, two groups to move things between, an hour and half-hour clock |
| Practice and Apply | 5 levels; 3 missions (a toy store, a pizza party, a mini market…) | 5 levels; 3 missions (a treasure hunt, a lemonade stand, a toy shop…) |
| Voice | Instructions are read aloud; 🔈 replays them, 🗣️ turns the voice on or off | The same |

Each grade's `index.js` lists its worlds (topic → world name, the three game names, icon, color) and achievements. Grades 1, 2 and 3 are created with the small factory in `js/gradegames/factory.js`; `js/gradegames/registry.js` tells the Games pages which grades have such a pack.

Progress is saved in the browser's progress record (`kids` for Kindergarten, `g5`, `g4`, `g3`, `g2` and `g1` for Grades 5 to 1).

Each topic is one file: `js/kgames/topics/*.js`, `js/g5games/topics/*.js`, `js/g4games/topics/*.js`, `js/g3games/topics/*.js`, `js/g2games/topics/*.js` or `js/g1games/topics/*.js`. It lists its Learn steps, Practice rounds and Apply missions. The engine in `engine.js` handles the frame, hints, drag-and-drop (mouse, touch, tap-then-tap or keyboard), stars, coins and celebrations.

## Folder structure

```
MathHub/
├── index.html                  Homepage (the first screen; asks for the grade on the first visit)
├── games/                      Games pages
│   ├── games.html              Topics for the student's grade
│   ├── topic.html              Choose Learn, Practice, or Apply   (?topic=area)
│   ├── learn.html              Learn mode                         (?topic=area)
│   ├── practice.html           Practice mode
│   └── apply.html              Apply mode
├── projects/
│   ├── projects.html           Projects by topic for the student's grade  (?topic=area)
│   └── project.html            One project                  (?id=store-play)
├── puzzles/
│   ├── puzzles.html            Today's puzzle, puzzle types, past puzzles
│   └── play.html               Play a puzzle   (?date=2026-12-01 for a daily one, ?type=sudoku for a new one)
├── css/
│   ├── base.css                Colors, fonts, header, footer, buttons (every page)
│   ├── components.css          Cards, chips, question cards, feedback, visuals (every page)
│   ├── home.css, games.css, projects.css, puzzles.css   One per section
├── js/
│   ├── pages/                  One script per page (home.js, games.js, play.js, ...)
│   ├── components/             Reusable pieces: questionCard.js, profile.js, ui.js, site.js, answerCheck.js
│   │   ├── boards/             Playable Sudoku / Cage Math board and Nonogram board
│   │   └── visuals/            Pictures drawn with SVG: ten-frames, number lines, clocks, fraction bars...
│   ├── kgames/                 Kindergarten game world: engine, rewards, hub, one file per topic
│   ├── g5games/                Grade 5 game world: engine, rewards, hub, exact math, visuals, one file per topic
│   ├── g4games/                Grade 4 game world: index (worlds), kit.js, one file per topic
│   ├── g3games/                Grade 3 game world: index (worlds), kit.js, one file per topic
│   ├── g2games/                Grade 2 game world: index (worlds), kit.js, one file per topic
│   ├── g1games/                Grade 1 game world: index (worlds), kit.js, one file per topic
│   ├── gradegames/             The factory and registry that plug grade packs into the Games pages
│   ├── puzzles/                Puzzle makers: sudoku.js, cage.js, nonogram.js, and daily.js (the daily schedule)
│   ├── data/
│   │   ├── curriculum.js       The six grades, and how to load their topics
│   │   ├── topics/grade-k.js … grade-5.js   Every topic: Learn content, Practice questions, Apply stories
│   │   ├── generators/         Functions that create fresh questions each time
│   │   ├── helpers.js          Shortcuts for building questions
│   │   ├── projects.js         Project Ideas: gathers projects/grade-k.js … grade-5.js (one project per topic)
│   │   └── puzzles.js          The "Math Puzzle" brain-teaser bank
│   └── utils/                  auth.js (the student's grade), storage.js (progress), dom.js, url.js,
│                               random.js, speech.js
├── assets/icons/favicon.svg
├── api/                        An account server (Azure Functions, Node.js). Not used by the site right now
│   ├── src/functions/api.js    Azure entry point: /api/signup, /api/login, /api/me, /api/progress, /api/username
│   ├── src/lib/handlers.js     What each API call does
│   ├── src/lib/security.js     Password hashing and log-in tokens
│   └── src/lib/store.js        Saves accounts: Azure Table Storage online, a JSON file on your computer
├── tools/dev-server.mjs        Runs the site and the API together on your computer (npm run dev)
├── tests/validate.mjs          Checks every topic, project, and puzzle
├── tests/api.mjs               Checks sign up, log in, grade changes, and progress saving
├── tests/g5math.mjs            Checks the exact math behind the Grade 5 games
├── tests/g4math.mjs … g1math.mjs  Check the Grade 4, 3, 2 and 1 games (every world loads; the helpers are correct)
├── staticwebapp.config.json    Azure Static Web Apps settings
└── package.json                Only used to run the checker (no dependencies)
```

### How the files connect

1. Each HTML page loads `css/base.css`, `css/components.css`, the section's CSS file, and **one** page script, for example `<script type="module" src="../js/pages/learn.js">`.
2. Every page script starts with `await initSite()`. If no grade has been picked yet, it shows the "What grade are you in?" picker. Then it draws the grade button in the header and returns the student's grade.
3. The grade always comes from that saved choice. The topic travels in the URL (`?topic=area`), so it stays the same across Learn, Practice, and Apply.
4. `storage.js` keeps progress in the browser (localStorage). Topic data is loaded only for the student's grade.

The old empty `script.js` and `style.css` in the project root are not used. You can delete them.

## Run it locally (VS Code)

Math Hub uses JavaScript modules, so it must be opened through a small web server, not by double-clicking a file. The included dev server works with nothing extra to install. (VS Code's Live Server works too.)

1. Install [Node.js](https://nodejs.org) (version 18 or newer) if you don't have it.
2. Open the `MathHub` folder in VS Code.
3. Open a terminal (**Terminal → New Terminal**) and type:
   ```bash
   npm run dev
   ```
   You can also use **Terminal → Run Task… → Start Math Hub**.
4. Open **http://localhost:4280** in your browser.
5. Press `Ctrl + C` in the terminal to stop it.

To start fresh in a browser, clear the site's data (or run `localStorage.clear()` in the browser console).


### Check the content

To check all the content, the Grade 1–5 game math, and the (unused) account API:

```bash
npm test
```

To check one grade:

```bash
node tests/validate.mjs 3
```

It generates hundreds of questions for every topic. It confirms that each one has an answer, a hint, and an explanation, that multiple-choice answers are among the choices, and that topic titles match the official curriculum list exactly.

## Version control (GitHub)

Commit a working version before every big change. That way you can always go back.

```bash
git add .
git commit -m "Describe what changed"
```

To put the project on GitHub the first time:

1. Create an **empty** repository on github.com. Do not add a README.
2. Run:
   ```bash
   git remote add origin https://github.com/<your-username>/math-hub.git
   git branch -M main
   git push -u origin main
   ```

A good habit is to make a branch for each big change (`git switch -c add-grade-6-topics`), test it with `npm run dev`, then merge it.

## Hosting (Azure Static Web Apps)

The site is plain files, so it needs no server code and no database.

1. Push the project to GitHub (see above).
2. In the [Azure portal](https://portal.azure.com), choose **Create a resource → Static Web App**, pick the **Free** plan, and connect your GitHub repository and the `main` branch.
3. Under **Build details**:
   - **Build preset:** `Custom`
   - **App location:** `/`
   - **Api location:** *(leave empty: the site doesn't use the API)*
   - **Output location:** *(leave empty)*
4. Click **Review + create**. Azure adds a GitHub Actions workflow to your repository. After that, every push to `main` updates the live site.

`staticwebapp.config.json` sets safe security headers and sends unknown addresses to the homepage.

### The unused account server

The `api/` folder still holds the account server from an earlier version (sign up, log in, progress saved online, `tests/api.mjs` checks it). The site no longer calls it. To bring accounts back later, set **Api location** to `api` and add the `MATHHUB_STORAGE` (Azure Table Storage connection string) and `MATHHUB_SECRET` settings. The pages would also need log in screens again.

## Adding content

### A new topic
Open `js/data/topics/grade-<n>.js` and copy an existing topic object. Give it a new `id` (lowercase-with-dashes) and the exact `title`. Then add the title to the list in `tests/validate.mjs` and run `npm test`.

Each topic has:
- `learn`, which holds `bigIdea`, `sections` (text and a picture), an optional `explore` widget, a step-by-step `example`, and `vocab`
- `practice`, a function that returns one new question each time it is called
- `apply`, a list of functions that each return a real-world story with several steps

### Projects
Every topic has **exactly one** project. Projects live in `js/data/projects/grade-<k|1|2|3|4|5>.js`, in the same order as the topics. Each one has a `topic` (the topic id in that grade), plus its title, materials, steps, and so on. When you add a topic, add its project in the same place in that grade's project file. `npm test` checks that every topic has exactly one project.

The **finished project** box on each project page comes from `js/data/projectResults.js`: a simple drawing (SVG) of the finished project, or a worked example with real numbers for projects that are mostly writing and math. `npm test` checks that every project has one.

### Puzzles
- **Math Puzzle:** add an object to `PUZZLES` in `js/data/puzzles.js` with `level` set to `starter` (K–1), `explorer` (2–3), or `challenger` (4–5).
- **Nonogram pictures:** add a drawing to `PICTURES` in `js/puzzles/nonogram.js`, using `#` for colored squares and `.` for blank ones. `npm test` checks that each picture can be solved without guessing.
- **Sizes and difficulty:** change `SUDOKU_SETTINGS`, `CAGE_SETTINGS`, or `NONOGRAM_SIZE`.

| Grade | Sudoku | Cage Math | Nonogram |
| --- | --- | --- | --- |
| K | 4×4, 10 given | 3×3, + | 5×5 |
| 1 | 4×4, 8 given | 3×3, + − | 5×5 |
| 2 | 4×4, 6 given | 4×4, + − | 5×5 |
| 3 | 9×9, ~41 given | 4×4, + − × | 8×8 |
| 4 | 9×9, ~37 given | 5×5, + − × ÷ | 8×8 |
| 5 | 9×9, ~33 given | 6×6, + − × ÷ | 8×8 |

Every Sudoku and Cage Math puzzle is checked to have exactly one answer. Both have a **Notes** button (or the N key) for writing small pencil marks in a square.

## Privacy

- There are no accounts. Students give **no personal information**: no name, email, birthday or password.
- The only things saved are the chosen grade and progress (scores, finished topics, puzzle streak, finished projects, game rewards and project photos). They stay in the browser on that device and are never sent anywhere.
- Students who share a computer and browser share progress. Clearing the browser's site data starts fresh.
- There is no tracking and there are no ads.
- If Math Hub will be used by a school or shared publicly, review it against your school's student-privacy rules and COPPA (US law for children under 13), especially if you later add accounts.


## About standards alignment

The topics follow the grade-by-grade curriculum list for Math Hub. **No Pennsylvania Core Standard codes are shown on the site yet.** This is on purpose: standards should be checked against the official PA Core Standards for Mathematics (Pennsylvania Department of Education / SAS portal) before any content is labeled as aligned. To add verified codes later, add a `standards: ['CC.2.1.3.C.1', ...]` field to a topic after checking it. The topic page can then display them.
