const catApiUrl = "https://api.thecatapi.com/v1/images/search?size=med&mime_types=jpg,png";
const catStorageKey = "vojtech-cat-of-the-day";

const catFigure = document.querySelector(".cat");
const catImage = catFigure.querySelector(".cat-image");
const catMessage = catFigure.querySelector(".cat-message");
let catFailed = false;
let catDay = "";

function dayKey() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function readSavedCat() {
  try {
    const cat = JSON.parse(localStorage.getItem(catStorageKey));
    return cat && typeof cat.url === "string" ? cat : null;
  } catch (error) {
    console.error("Unable to read the saved cat:", error);
    return null;
  }
}

function saveCat(cat) {
  try {
    localStorage.setItem(catStorageKey, JSON.stringify(cat));
  } catch (error) {
    console.error("Unable to save the cat of the day:", error);
  }
}

function updateCatText() {
  const english = document.documentElement.lang === "en";
  catImage.alt = english ? "Cat of the day" : "Kočka dne";
  catMessage.textContent = !catFailed
    ? ""
    : english
      ? "The cat could not be loaded. Refresh the page to try again."
      : "Kočku se nepodařilo načíst. Zkuste obnovit stránku.";
}

// Nová kočka se stahuje jednou denně, do půlnoci zůstává uložená v prohlížeči.
async function loadCatOfTheDay() {
  const today = dayKey();
  if (catDay === today) {
    return;
  }
  catDay = today;
  catFailed = false;

  const savedCat = readSavedCat();
  if (savedCat && savedCat.date === today) {
    catImage.src = savedCat.url;
    updateCatText();
    return;
  }

  try {
    const response = await fetch(catApiUrl, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) {
      throw new Error(`Cat API request failed with status ${response.status}`);
    }
    const [cat] = await response.json();
    if (!cat || typeof cat.url !== "string") {
      throw new Error("Cat API returned an invalid image");
    }
    saveCat({ date: today, url: cat.url });
    catImage.src = cat.url;
  } catch (error) {
    console.error("Unable to load the cat of the day:", error);
    catDay = "";
    if (savedCat) {
      // Lepší včerejší kočka než žádná.
      catImage.src = savedCat.url;
    } else {
      catFailed = true;
    }
  }
  updateCatText();
}

catImage.addEventListener("load", () => catFigure.classList.add("is-loaded"));
catImage.addEventListener("error", () => {
  catImage.removeAttribute("src");
  catFailed = true;
  updateCatText();
});

document.addEventListener("languagechange", updateCatText);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    loadCatOfTheDay();
  }
});

updateCatText();
loadCatOfTheDay();
