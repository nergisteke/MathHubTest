"""Builds every HTML page (shared header, nav and footer). Run: python3 tools/build_pages.py"""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

LOGO = '''<span class="logo-mark" aria-hidden="true">✦</span>'''

def page(path, title, description, section, css, script, main, body_class=''):
    depth = path.count('/')
    p = '../' * depth
    def cur(name):
        return ' aria-current="page"' if name == section else ''
    links = ''.join(f'<link rel="stylesheet" href="{p}css/{c}.css">\n  ' for c in ['base', 'components'] + css + ['theme'])
    navblock = f'''      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="main-nav">
        <span class="nav-toggle-bars" aria-hidden="true"></span>
        <span class="nav-toggle-text">Menu</span>
      </button>
      <nav id="main-nav" class="main-nav" aria-label="Main">
        <ul>
          <li><a class="nav-link nav-games" href="{p}games/games.html"{cur('games')}>Games</a></li>
          <li><a class="nav-link nav-projects" href="{p}projects/projects.html"{cur('projects')}>Projects</a></li>
          <li><a class="nav-link nav-puzzles" href="{p}puzzles/puzzles.html"{cur('puzzles')}>Puzzles</a></li>
        </ul>
      </nav>
      <div id="profile" class="profile"></div>
'''
    html = f'''<!DOCTYPE html>
<html lang="en" data-root="{p}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <meta name="theme-color" content="#6558d3">
  <link rel="icon" href="{p}assets/icons/favicon.svg" type="image/svg+xml">
  {links}<script type="module" src="{p}js/pages/{script}.js"></script>
</head>
<body class="{body_class}">
  <a class="skip-link" href="#main">Skip to main content</a>

  <header class="site-header">
    <div class="header-inner">
      <a class="logo" href="{p}index.html"{cur('home')}>
        {LOGO}
        <span class="logo-text">Math Hub</span>
      </a>
{navblock}    </div>
  </header>

  <main id="main" class="page" tabindex="-1">
{main}
  </main>

  <footer class="site-footer">
    <p class="footer-bottom">© <span id="year">2026</span> Math Hub</p>
  </footer>
</body>
</html>
'''
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full) or ROOT, exist_ok=True)
    with open(full, 'w') as f:
        f.write(html)

APP = '''    <div id="app" class="container">
      <p class="loading" role="status">Loading…</p>
    </div>'''

HOME = '''    <div class="container home-hero">
      <h1 class="welcome">Welcome to Math Hub!</h1>
      <p class="home-mission">Math Hub is where math turns into play. Explore games, build projects and crack puzzles that make every number fun.</p>

      <div id="continue" class="continue" hidden></div>


      <nav class="home-links" aria-label="Math Hub sections">
        <a class="home-link" href="games/games.html"><span class="home-link-icon" aria-hidden="true">🎮</span>Games</a>
        <a class="home-link" href="projects/projects.html"><span class="home-link-icon" aria-hidden="true">🎨</span>Projects</a>
        <a class="home-link" href="puzzles/puzzles.html"><span class="home-link-icon" aria-hidden="true">🧩</span>Puzzles</a>
      </nav>
    </div>'''

PROJECTS = '''    <div class="container">
      <header class="page-head projects-head">
        <p class="eyebrow">Hands-on math</p>
        <h1>Project Ideas <span id="projects-grade" class="h1-sub"></span></h1>
        <p class="lead">Build, measure, and create! Pick a topic to find a project.</p>
      </header>
      <section class="filters">
        <label for="topic-filter" class="filter-label">Choose a topic</label>
        <select id="topic-filter" class="topic-select"></select>
      </section>
      <p id="project-count" class="filter-count" role="status" aria-live="polite"></p>
      <div id="project-list" class="card-grid project-grid">
        <p class="loading">Loading projects…</p>
      </div>
    </div>'''

PUZZLES = '''    <div class="container">
      <header class="page-head puzzles-head">
        <p class="eyebrow">A new puzzle every day</p>
        <h1>Puzzles <span id="puzzle-grade" class="h1-sub"></span></h1>
        <p id="streak" class="streak" role="status"></p>
      </header>
      <section id="today" class="today-section" aria-label="Today’s puzzle">
        <p class="loading">Loading today’s puzzle…</p>
      </section>
      <section class="types-section" aria-labelledby="types-title">
        <h2 id="types-title">Play any puzzle</h2>
        <div id="types" class="type-grid"></div>
      </section>
      <section class="archive-section" aria-labelledby="archive-title">
        <div class="archive-head">
          <h2 id="archive-title">Past daily puzzles</h2>
        </div>
        <p class="small">Missed a day? Try the puzzles from the last two weeks.</p>
        <ul id="archive" class="archive-list"></ul>
      </section>
    </div>'''

page('index.html', 'Math Hub · Math Games, Projects & Puzzles for Grades K–5', 'Math Hub: math games, projects, and puzzles for grades K–5.', 'home', ['home'], 'home', HOME, 'home')
page('games/games.html', 'Games | Math Hub', 'Math topics for your grade.', 'games', ['games', 'kgames', 'g5games', 'g4games', 'g3games', 'g2games', 'g1games', 'arcade', 'levelmap', 'g2world'], 'games', APP)
page('games/topic.html', 'Topic | Math Hub', 'Learn, practice, and apply a math topic.', 'games', ['games', 'kgames', 'g5games', 'g4games', 'g3games', 'g2games', 'g1games', 'arcade', 'levelmap', 'g2world'], 'topic', APP)
for m, label in [('learn', 'Learn'), ('practice', 'Practice'), ('apply', 'Apply')]:
    page(f'games/{m}.html', f'{label} | Math Hub', f'{label} a math topic on Math Hub.', 'games', ['games', 'kgames', 'g5games', 'g4games', 'g3games', 'g2games', 'g1games', 'arcade', 'levelmap', 'g2world'], m, APP, f'mode-page page-{m}')
page('projects/projects.html', 'Project Ideas | Math Hub', 'Hands-on math projects for your grade.', 'projects', ['projects'], 'projects', PROJECTS)
page('projects/project.html', 'Project | Math Hub', 'A hands-on math project.', 'projects', ['projects'], 'project', APP)
page('puzzles/puzzles.html', 'Puzzles | Math Hub', 'A new math puzzle every day.', 'puzzles', ['puzzles'], 'puzzles', PUZZLES)
page('puzzles/play.html', 'Puzzle | Math Hub', 'Play a math puzzle.', 'puzzles', ['puzzles'], 'play', APP)
print('done')
