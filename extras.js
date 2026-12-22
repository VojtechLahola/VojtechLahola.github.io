// Drobnosti navíc: tečky v úvodu, propojení technologií s projekty a konzole.
const calmMotion = matchMedia("(prefers-reduced-motion: reduce)");

/* Tečky v úvodu: rozsvítí se kolem myši, kliknutí po nich pošle vlnu. */
const intro = document.querySelector(".intro");
const dots = document.querySelector(".intro-dots");
const dotsContext = dots.getContext("2d");
const dotSpacing = 24;
const glowRadius = 170;
let pointer = null;
let glow = 0;
let waves = [];
let dotsFrame = 0;
let textBoxes = [];

// Pod textem se tečky nekreslí, aby se dobře četl.
function measureText() {
  const origin = dots.getBoundingClientRect();
  textBoxes = [...intro.querySelectorAll("h1, .intro-role, .intro-summary, .intro-links a, .intro-cat h2")].flatMap((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return [...range.getClientRects()].map((box) => ({
      left: box.left - origin.left - 12,
      right: box.right - origin.left + 12,
      top: box.top - origin.top - 6,
      bottom: box.bottom - origin.top + 6,
    }));
  });
}

function isUnderText(x, y) {
  return textBoxes.some((box) => x > box.left && x < box.right && y > box.top && y < box.bottom);
}

function refreshDots() {
  measureText();
  drawDots(performance.now());
}

function drawDots(time) {
  const width = dots.clientWidth;
  const height = dots.clientHeight;
  dotsContext.clearRect(0, 0, width, height);
  waves = waves.filter((wave) => time - wave.start < 1600);
  for (let y = dotSpacing / 2; y < height; y += dotSpacing) {
    for (let x = dotSpacing / 2; x < width; x += dotSpacing) {
      if (isUnderText(x, y)) {
        continue;
      }
      let light = 0;
      if (pointer) {
        light = glow * Math.max(0, 1 - Math.hypot(x - pointer.x, y - pointer.y) / glowRadius);
      }
      waves.forEach((wave) => {
        const age = (time - wave.start) / 1600;
        const offset = Math.abs(Math.hypot(x - wave.x, y - wave.y) - age * 900);
        light = Math.max(light, (1 - age) * Math.max(0, 1 - offset / 60));
      });
      const size = 1.5 + light * 2;
      dotsContext.fillStyle = light > 0.02 ? `rgba(138, 184, 245, ${0.16 + light * 0.75})` : "#363d46";
      dotsContext.fillRect(x - size / 2, y - size / 2, size, size);
    }
  }
}

function animateDots(time) {
  const target = pointer && pointer.inside ? 1 : 0;
  glow += (target - glow) * 0.12;
  drawDots(time);
  const isMoving = waves.length > 0 || Math.abs(target - glow) > 0.01;
  dotsFrame = isMoving ? requestAnimationFrame(animateDots) : 0;
}

function wakeDots() {
  if (!dotsFrame) {
    dotsFrame = requestAnimationFrame(animateDots);
  }
}

function placePointer(event) {
  const box = dots.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

new ResizeObserver(() => {
  const ratio = Math.min(devicePixelRatio, 2);
  dots.width = Math.round(dots.clientWidth * ratio);
  dots.height = Math.round(dots.clientHeight * ratio);
  dotsContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  refreshDots();
}).observe(dots);
document.fonts.ready.then(refreshDots);
document.addEventListener("languagechange", refreshDots);

intro.addEventListener("pointermove", (event) => {
  if (event.pointerType === "mouse" && !calmMotion.matches) {
    pointer = { ...placePointer(event), inside: true };
    wakeDots();
  }
});
intro.addEventListener("pointerleave", () => {
  if (pointer) {
    pointer.inside = false;
    wakeDots();
  }
});
intro.addEventListener("click", (event) => {
  // Klávesnice posílá kliknutí bez souřadnic.
  if (event.detail > 0 && !calmMotion.matches) {
    waves.push({ ...placePointer(event), start: performance.now() });
    wakeDots();
  }
});

/* Technologie, které mají svůj projekt, fungují jako filtr. */
const projectRows = [...document.querySelectorAll(".project-row")];
const filterBar = document.querySelector(".project-filter");
const techButtons = [];
let activeTech = null;

function projectTags(row) {
  return [...row.querySelectorAll(".tag-list span")];
}

function usesTech(tag, tech) {
  return tag.textContent === tech || tag.textContent.startsWith(`${tech} `);
}

function selectTech(tech) {
  activeTech = tech;
  projectRows.forEach((row) => {
    const matching = projectTags(row).filter((tag) => tech && usesTech(tag, tech));
    row.classList.toggle("is-dimmed", Boolean(tech) && matching.length === 0);
    projectTags(row).forEach((tag) => tag.classList.toggle("is-match", matching.includes(tag)));
  });
  techButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.tech === tech)));
  filterBar.hidden = !tech;
  filterBar.querySelector("span").textContent = tech || "";
}

document.querySelectorAll(".tech-grid p span").forEach((label) => {
  const tech = label.textContent;
  const count = projectRows.filter((row) => projectTags(row).some((tag) => usesTech(tag, tech))).length;
  if (count === 0) {
    return;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tech = tech;
  button.setAttribute("aria-pressed", "false");
  const number = document.createElement("small");
  number.textContent = count;
  button.append(tech, number);
  button.addEventListener("click", () => {
    selectTech(activeTech === tech ? null : tech);
    if (activeTech) {
      document.querySelector("#projects").scrollIntoView();
    }
  });
  techButtons.push(button);
  label.replaceWith(button);
});
filterBar.querySelector("button").addEventListener("click", () => selectTech(null));

/* Konzole */
const consoleOutput = document.querySelector(".console-output");
const consoleForm = document.querySelector(".console-form");
const consoleInput = consoleForm.querySelector("input");
const consoleHistory = [];
let historyIndex = 0;
let wasUsed = false;

function printLine(text, className = "") {
  const line = document.createElement("p");
  line.className = className;
  line.textContent = text;
  consoleOutput.append(line);
}

async function printCat(argument) {
  const isToday = argument === "today";
  const picture = document.createElement("img");
  picture.alt = isToday ? translatedText("Dnešní kočka", "Today’s cat") : translatedText("Náhodná kočka", "Random cat");
  picture.addEventListener("load", scrollConsole);
  picture.addEventListener("error", () => {
    const message = document.createElement("p");
    message.textContent = translatedText("Tahle kočka utekla. Zkuste cat znovu.", "This cat ran away. Try cat again.");
    picture.replaceWith(message);
  });
  consoleOutput.append(picture);
  picture.src = isToday ? catForDay(currentDay()).url : await randomCatUrl();
}

function printProjects() {
  projectRows.forEach((row, index) => printLine(`${index + 1}  ${row.querySelector("h3").textContent}`));
  printLine(translatedText("Otevřete ho třeba příkazem: open 1", "Open one with, for example: open 1"), "is-quiet");
}

function openProject(argument) {
  const row = projectRows[Number(argument) - 1];
  const link = row && row.querySelector(".tag-list a");
  if (!link) {
    printLine(translatedText("Napište číslo projektu, třeba: open 1", "Add a project number, for example: open 1"));
    return;
  }
  printLine(link.href);
  window.open(link.href, "_blank", "noopener");
}

function filterProjects(argument) {
  const button = techButtons.find(({ dataset }) => dataset.tech.toLowerCase() === argument.toLowerCase());
  if (!button) {
    const names = techButtons.map(({ dataset }) => dataset.tech).join(", ");
    printLine(translatedText(`Vyberte technologii: ${names}`, `Pick a technology: ${names}`));
    return;
  }
  selectTech(button.dataset.tech);
  document.querySelector("#projects").scrollIntoView();
}

const jokes = [
  ["Existuje 10 druhů lidí: ti, kteří rozumí binární soustavě, a ti ostatní.", "There are 10 kinds of people: those who understand binary and those who don’t."],
  ["U mě to funguje.", "It works on my machine."],
  ["To není chyba, to je funkce.", "It’s not a bug, it’s a feature."],
  ["V programování jsou těžké dvě věci: mazání cache, pojmenování a chyby o jedničku.", "There are two hard things in programming: cache invalidation, naming things and off-by-one errors."],
  ["Kočka na klávesnici je taky code review.", "A cat on the keyboard counts as a code review."],
];
let jokeIndex = Math.floor(Math.random() * jokes.length);

function printJoke() {
  printLine(translatedText(...jokes[jokeIndex]));
  jokeIndex = (jokeIndex + 1) % jokes.length;
}

// Hra běží, dokud je tajné číslo nastavené. Čísla se pak berou jako tipy.
let secretNumber = null;
let guessCount = 0;

function startGuessing() {
  secretNumber = 1 + Math.floor(Math.random() * 100);
  guessCount = 0;
  printLine(translatedText("Myslím si číslo od 1 do 100. Napište tip.", "I’m thinking of a number from 1 to 100. Type a guess."));
}

function checkGuess(guess) {
  guessCount += 1;
  if (guess === secretNumber) {
    printLine(translatedText(`Správně! Počet pokusů: ${guessCount}`, `Correct! Guesses: ${guessCount}`));
    secretNumber = null;
  } else {
    printLine(guess < secretNumber ? translatedText("Víc.", "Higher.") : translatedText("Míň.", "Lower."));
  }
}

const commands = {
  help: {
    about: ["vypíše příkazy", "lists the commands"],
    run: () => Object.entries(commands).forEach(([name, { about }]) => {
      if (about) {
        printLine(`${name.padEnd(10)}${translatedText(...about)}`);
      }
    }),
  },
  about: {
    about: ["kdo jsem", "who I am"],
    run: () => printLine(document.querySelector(".intro-summary").textContent),
  },
  projects: { about: ["moje projekty", "my projects"], run: printProjects },
  open: { about: ["otevře projekt", "opens a project"], run: openProject },
  filter: { about: ["filtruje projekty", "filters projects"], run: filterProjects },
  stack: {
    about: ["s čím pracuji", "what I work with"],
    run: () => document.querySelectorAll(".tech-grid p").forEach((group) => {
      printLine([...group.children].map((item) => item.dataset.tech || item.textContent).join(", "));
    }),
  },
  cv: {
    about: ["stáhne životopis", "downloads my CV"],
    run: () => document.querySelector(".intro-links a[download]").click(),
  },
  cat: { about: ["náhodná kočka", "random cat"], run: printCat },
  joke: { about: ["vtip o programování", "programming joke"], run: printJoke },
  guess: { about: ["hádání čísla", "guess the number"], run: startGuessing },
  dice: {
    about: ["hodí kostkou", "rolls a die"],
    run: () => printLine(String(1 + Math.floor(Math.random() * 6))),
  },
  date: {
    about: ["datum a čas", "date and time"],
    run: () => printLine(new Date().toLocaleString(translatedText("cs-CZ", "en-GB"), { dateStyle: "full", timeStyle: "short" })),
  },
  history: {
    about: ["předchozí příkazy", "previous commands"],
    run: () => consoleHistory.forEach((entry, index) => printLine(`${index + 1}  ${entry}`)),
  },
  lang: {
    about: ["přepne jazyk", "switches the language"],
    run: () => {
      document.querySelector(".language-toggle").click();
      printLine(translatedText("Přepnuto do češtiny.", "Switched to English."));
    },
  },
  clear: { about: ["vyčistí konzoli", "clears the console"], run: () => consoleOutput.replaceChildren() },
  meow: { run: () => printLine(" /\\_/\\\n( o.o )\n > ^ <") },
  sudo: { run: () => printLine(translatedText("Tady velí kočka.", "The cat is in charge here.")) },
  echo: { run: (argument) => printLine(argument) },
};

function scrollConsole() {
  consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

function runCommand(text) {
  const [name, ...rest] = text.trim().split(/\s+/);
  if (!name) {
    return;
  }
  printLine(`$ ${text.trim()}`, "is-command");
  const key = name.toLowerCase();
  if (secretNumber !== null && /^\d+$/.test(key)) {
    checkGuess(Number(key));
  } else if (Object.hasOwn(commands, key)) {
    commands[key].run(rest.join(" "));
  } else {
    printLine(translatedText(`Příkaz ${name} neznám. Zkuste help.`, `I don’t know ${name}. Try help.`));
  }
  scrollConsole();
}

function submitCommand(text) {
  wasUsed = true;
  if (text.trim()) {
    consoleHistory.push(text.trim());
  }
  historyIndex = consoleHistory.length;
  runCommand(text);
}

consoleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  submitCommand(consoleInput.value);
  consoleInput.value = "";
});

consoleInput.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
    return;
  }
  event.preventDefault();
  historyIndex += event.key === "ArrowUp" ? -1 : 1;
  historyIndex = Math.max(0, Math.min(historyIndex, consoleHistory.length));
  consoleInput.value = consoleHistory[historyIndex] || "";
});

document.querySelectorAll(".console-shortcuts button").forEach((button) => {
  button.addEventListener("click", () => submitCommand(button.textContent));
});

function startConsole() {
  consoleInput.setAttribute("aria-label", translatedText("Příkaz", "Command"));
  if (!wasUsed) {
    consoleOutput.replaceChildren();
    runCommand("help");
  }
}
document.addEventListener("languagechange", startConsole);
startConsole();
