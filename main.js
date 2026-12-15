/* ==========================================================================
   zaqar-portfolio — main.js
   v0.0.1a01 · Vanilla JS, zero dependencies.
   Modules: version meta, clock, typing, GitHub data, terminal, scroll-spy.
   ========================================================================== */
"use strict";

(() => {
  const VERSION = "v0.0.1a01";
  const GITHUB_USER = "codewithzaqar";
  const API = "https://api.github.com";
  const PROFILE_URL = `https://github.com/${GITHUB_USER}`;

  const $ = (sel, root = document) => root.querySelector(sel);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1. Version & year ---------- */
  document.querySelectorAll("[data-version]").forEach((el) => { el.textContent = VERSION; });
  $("#year").textContent = String(new Date().getFullYear());

  /* ---------- 2. Live clock (Yerevan, UTC+4) ---------- */
  const clockEl = $("#clock");
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Yerevan", hour12: false,
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    const tick = () => { clockEl.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  } catch {
    clockEl.textContent = "UTC+4";
  }

  /* ---------- 3. Typing effect ---------- */
  const PHRASES = [
    "Building developer tools, programming languages & open source.",
    "C · C++ · Rust · Python · JavaScript",
    "Compilers, kernels, CLI tools — from scratch.",
    "Learning something new every day.",
  ];
  const typedEl = $("#typed");

  if (!reducedMotion) {
    let phrase = 0, char = 0, deleting = false;
    typedEl.textContent = "";

    const step = () => {
      const text = PHRASES[phrase];
      char += deleting ? -1 : 1;
      typedEl.textContent = text.slice(0, char);

      let delay = deleting ? 22 : 45;
      if (!deleting && char === text.length) { delay = 2200; deleting = true; }
      else if (deleting && char === 0) {
        deleting = false;
        phrase = (phrase + 1) % PHRASES.length;
        delay = 400;
      }
      setTimeout(step, delay);
    };
    setTimeout(step, 600);
  }

  /* ---------- 4. GitHub data (live, with graceful fallback) ---------- */
  async function fetchJSON(url) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(url, {
        signal: ctrl.signal,
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;          // textContent only — API data is never trusted as HTML
    return el;
  }

  function renderRepos(repos) {
    const list = $("#repo-list");
    const own = repos
      .filter((r) => !r.fork)
      .sort((a, b) =>
        b.stargazers_count - a.stargazers_count ||
        String(b.pushed_at).localeCompare(String(a.pushed_at)));

    list.replaceChildren();
    for (const repo of own) {
      const row = document.createElement("a");
      row.className = "repo-row";
      row.href = repo.html_url;
      row.target = "_blank";
      row.rel = "noopener noreferrer";
      row.title = repo.description || repo.name;

      const stars = repo.stargazers_count;
      row.append(
        span(stars > 0 ? "repo-stars" : "repo-stars zero", stars > 0 ? `★ ${stars}` : "·"),
        span("repo-name", repo.name),
        span("repo-lang", repo.language || "—"),
        span("repo-desc", repo.description || ""),
      );
      list.append(row);
    }
    return own;
  }

  async function loadGitHub() {
    const status = $("#repo-status");
    const list = $("#repo-list");
    status.textContent = "Loading repositories from the GitHub API…";
    list.setAttribute("aria-busy", "true");

    const [userRes, reposRes] = await Promise.allSettled([
      fetchJSON(`${API}/users/${GITHUB_USER}`),
      fetchJSON(`${API}/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`),
    ]);

    let own = null;
    if (reposRes.status === "fulfilled") {
      own = renderRepos(reposRes.value);
      $("#stat-stars").textContent = String(own.reduce((n, r) => n + r.stargazers_count, 0));
      status.textContent = `${own.length} repositories · sorted by stars · live from the GitHub API`;
    } else {
      status.textContent = "GitHub API unreachable (offline or rate-limited) — browse the archive on github.com/codewithzaqar.";
    }

    if (userRes.status === "fulfilled") {
      $("#stat-repos").textContent = String(userRes.value.public_repos);
      $("#stat-followers").textContent = String(userRes.value.followers);
    } else if (own) {
      $("#stat-repos").textContent = String(own.length);
    }
    list.setAttribute("aria-busy", "false");
  }
  loadGitHub();

  /* ---------- 5. Interactive terminal ---------- */
  const output = $("#term-output");
  const form = $("#term-form");
  const input = $("#term-input");
  const history = [];
  let historyIdx = 0;

  function print(text, className = "") {
    for (const line of String(text).split("\n")) {
      const p = document.createElement("p");
      p.className = `term-line ${className}`.trim();
      p.textContent = line;
      output.append(p);
    }
    output.scrollTop = output.scrollHeight;
  }

  function echo(raw) {
    const p = document.createElement("p");
    p.className = "term-line term-echo";
    p.append(span("term-prompt", "zaqar@portfolio:~$"), span("term-cmd", ` ${raw}`));
    output.append(p);
  }

  const HELP = [
    "Available commands:",
    "  about     who I am",
    "  projects  featured repositories",
    "  skills    languages & tools",
    "  contact   how to reach me",
    "  github    open my GitHub profile",
    "  whoami    print current user",
    "  date      print current date & time",
    "  echo      print text",
    "  version   print portfolio version",
    "  clear     clear the terminal",
  ].join("\n");

  const COMMANDS = {
    help: () => HELP,
    about: () => "Zaqar Hakobyan — software developer from Armenia.\nDeveloper tools, programming languages, and open source.",
    projects: () => [
      "★ fermion    — systems language & compiler (C)",
      "★ NovaScript — scripting language + bytecode VM (Python)",
      "★ femto      — nano-style terminal editor (Python)",
      "★ vexos      — vim-like OS environment (Python/Qt)",
      "★ strut      — zero-dependency CSS framework",
      "★ wikilite   — vanilla-JS Wikipedia client",
      `All repositories: ${PROFILE_URL}?tab=repositories`,
    ].join("\n"),
    skills: () => "C · C++ · Rust · Python · JavaScript/TypeScript\nLinux · GCC/Clang · CMake · Cargo · Git · Sublime Text",
    contact: () => `GitHub:  ${PROFILE_URL}\nWebsite: https://codewithzaqar.github.io`,
    github: () => {
      window.open(PROFILE_URL, "_blank", "noopener");
      return `Opening ${PROFILE_URL} …`;
    },
    whoami: () => "guest — but zaqar owns this place.",
    date: () => new Date().toString(),
    echo: (args) => args.join(" "),
    version: () => `zaqar-portfolio ${VERSION}`,
    clear: () => { output.replaceChildren(); return null; },
    sudo: () => "zaqar is not in the sudoers file. This incident will be reported.",
  };

  print(`ZAQAR portfolio shell — ${VERSION}`, "term-star");
  print("Type 'help' to list available commands.");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    input.value = "";
    echo(raw);
    if (!raw) return;

    history.push(raw);
    historyIdx = history.length;

    const [cmd, ...args] = raw.split(/\s+/);
    const handler = COMMANDS[cmd.toLowerCase()];
    if (handler) {
      const result = handler(args);
      if (result !== null) print(result);
    } else {
      print(`command not found: ${cmd} — type 'help'`, "term-error");
    }
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIdx > 0) input.value = history[--historyIdx];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx < history.length - 1) input.value = history[++historyIdx];
      else { historyIdx = history.length; input.value = ""; }
    }
  });

  $("#term").addEventListener("click", () => {
    if (window.getSelection().isCollapsed) input.focus();
  });

  /* ---------- 6. Scroll-spy nav ---------- */
  const navLinks = new Map();
  document.querySelectorAll('header nav a[href^="#"]').forEach((a) => {
    navLinks.set(a.getAttribute("href").slice(1), a);
  });
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.remove("nav-active"));
      navLinks.get(entry.target.id)?.classList.add("nav-active");
    }
  }, { rootMargin: "-30% 0px -60% 0px" });
  navLinks.forEach((_, id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });

  /* ---------- Console banner ---------- */
  console.log(
    `%c★ ZAQAR%c ${VERSION} — curious how it works? ${PROFILE_URL}`,
    "color:#ffff66;background:#0f0f23;padding:2px 6px;",
    "color:#00cc00;background:#0f0f23;padding:2px 6px;",
  );
})();
