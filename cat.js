const catApiUrl = "https://api.thecatapi.com/v1/images/search?mime_types=jpg,png";
const favouritesKey = "vojtech-favourite-cats";
const dayLength = 24 * 60 * 60 * 1000;

const card = document.querySelector(".cat-card");
const image = card.querySelector(".cat-image");
const openButton = card.querySelector(".cat-open");
const caption = card.querySelector(".cat-date");
const statusMessage = card.querySelector(".cat-error");
const previousButton = card.querySelector(".cat-previous");
const nextButton = card.querySelector(".cat-next");
const favouriteButton = card.querySelector(".cat-favourite");
const randomButton = card.querySelector(".cat-random");
const archiveList = document.querySelector(".cat-archive");
const favouritesSection = document.querySelector(".cat-favourites");
const favouritesList = document.querySelector(".cat-favourites-list");
const viewer = document.querySelector(".cat-viewer");
const viewerImage = viewer.querySelector("img");

function translatedText(czech, english) {
  return document.documentElement.lang === "en" ? english : czech;
}

// Číslo dne podle místního kalendáře, takže se kočka mění o půlnoci.
function currentDay() {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / dayLength;
}

function catForDay(day) {
  const id = catIds[day % catIds.length];
  return { day, url: `https://cdn2.thecatapi.com/images/${id}.jpg` };
}

function formatDay(day, options) {
  return new Intl.DateTimeFormat(translatedText("cs-CZ", "en-GB"), { ...options, timeZone: "UTC" })
    .format(new Date(day * dayLength));
}

function catLabel(cat) {
  if (cat.day === undefined) {
    return translatedText("Náhodná kočka", "Random cat");
  }
  if (cat.day === today) {
    return translatedText("Dnešní kočka", "Today’s cat");
  }
  if (cat.day === today - 1) {
    return translatedText("Včerejší kočka", "Yesterday’s cat");
  }
  return formatDay(cat.day, { day: "numeric", month: "long", year: "numeric" });
}

function readFavourites() {
  try {
    const saved = JSON.parse(localStorage.getItem(favouritesKey));
    return Array.isArray(saved)
      ? saved.filter((url) => typeof url === "string" && url.startsWith("https://"))
      : [];
  } catch (error) {
    console.error("Unable to read favourite cats:", error);
    return [];
  }
}

let today = currentDay();
let shownCat = catForDay(today);
let favourites = readFavourites();

function updateControls() {
  const isFavourite = favourites.includes(shownCat.url);
  caption.textContent = catLabel(shownCat);
  image.alt = catLabel(shownCat);
  previousButton.setAttribute("aria-label", translatedText("Předchozí den", "Previous day"));
  nextButton.setAttribute("aria-label", translatedText("Další den", "Next day"));
  nextButton.disabled = shownCat.day === today;
  openButton.setAttribute("aria-label", translatedText("Zvětšit kočku", "Enlarge cat"));
  favouriteButton.textContent = isFavourite ? "♥" : "♡";
  favouriteButton.setAttribute("aria-pressed", String(isFavourite));
  favouriteButton.setAttribute("aria-label", translatedText("Oblíbená kočka", "Favourite cat"));
  viewer.querySelector("button").setAttribute("aria-label", translatedText("Zavřít", "Close"));
}

function showCat(cat) {
  shownCat = cat;
  statusMessage.textContent = "";
  if (image.src !== cat.url) {
    card.classList.add("is-loading");
    image.src = cat.url;
  }
  updateControls();
}

function openViewer(cat) {
  viewerImage.src = cat.url;
  viewerImage.alt = catLabel(cat);
  viewer.showModal();
}

function createThumbnail(cat, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cat-thumbnail";

  const picture = document.createElement("img");
  picture.src = cat.url;
  picture.alt = label ? "" : translatedText("Oblíbená kočka", "Favourite cat");
  picture.loading = "lazy";
  picture.decoding = "async";
  picture.addEventListener("error", () => button.remove());
  button.append(picture);

  if (label) {
    const text = document.createElement("span");
    text.textContent = label;
    button.append(text);
  }
  button.addEventListener("click", () => openViewer(cat));
  return button;
}

function renderArchive() {
  if (!archiveList) {
    return;
  }
  const count = Math.min(Number(archiveList.dataset.days), catIds.length - 1);
  const thumbnails = Array.from({ length: count }, (_, index) => {
    const cat = catForDay(today - index - 1);
    return createThumbnail(cat, formatDay(cat.day, { day: "numeric", month: "short" }));
  });
  archiveList.replaceChildren(...thumbnails);
}

function renderFavourites() {
  if (!favouritesSection) {
    return;
  }
  favouritesSection.hidden = favourites.length === 0;
  favouritesList.replaceChildren(...favourites.map((url) => createThumbnail({ url })));
}

async function randomCatUrl() {
  try {
    const response = await fetch(catApiUrl, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) {
      throw new Error(`Cat API request failed with status ${response.status}`);
    }
    return (await response.json())[0].url;
  } catch (error) {
    // Když API neodpovídá, vybere se kočka z vlastního seznamu.
    console.error("Unable to load a random cat:", error);
    return catForDay(Math.floor(Math.random() * catIds.length)).url;
  }
}

async function showRandomCat() {
  randomButton.disabled = true;
  showCat({ url: await randomCatUrl() });
  randomButton.disabled = false;
}

image.addEventListener("load", () => card.classList.remove("is-loading"));
image.addEventListener("error", () => {
  card.classList.remove("is-loading");
  statusMessage.textContent = translatedText(
    "Tahle kočka se někam zatoulala. Zkuste jinou.",
    "This cat has wandered off. Try another one.",
  );
});

previousButton.addEventListener("click", () => {
  // Z náhodné kočky se šipkou vrátíte k dnešní.
  showCat(catForDay(shownCat.day === undefined ? today : shownCat.day - 1));
});
nextButton.addEventListener("click", () => {
  showCat(catForDay(shownCat.day === undefined ? today : Math.min(shownCat.day + 1, today)));
});
randomButton.addEventListener("click", showRandomCat);
openButton.addEventListener("click", () => openViewer(shownCat));

favouriteButton.addEventListener("click", () => {
  favourites = favourites.includes(shownCat.url)
    ? favourites.filter((url) => url !== shownCat.url)
    : [shownCat.url, ...favourites];
  try {
    localStorage.setItem(favouritesKey, JSON.stringify(favourites));
  } catch (error) {
    console.error("Unable to save favourite cats:", error);
  }
  updateControls();
  renderFavourites();
});

viewer.addEventListener("click", (event) => {
  if (event.target !== viewerImage) {
    viewer.close();
  }
});

document.addEventListener("languagechange", () => {
  updateControls();
  renderArchive();
  renderFavourites();
});

// Stránka otevřená přes půlnoc dostane po návratu novou kočku.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && currentDay() !== today) {
    today = currentDay();
    showCat(catForDay(today));
    renderArchive();
  }
});

showCat(shownCat);
renderArchive();
renderFavourites();
