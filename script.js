const currentYear = document.querySelector("#current-year");
const languageKey = "vojtech-language";
const languageButtons = document.querySelectorAll(".language-toggle");

function applyLanguage(language) {
  document.documentElement.lang = language === "en" ? "en" : "cs";
  document.title = document.body.dataset[language === "en" ? "titleEn" : "titleCs"] || document.title;
  document.querySelectorAll("[data-cs][data-en]").forEach((element) => {
    const text = element.dataset[language === "en" ? "en" : "cs"];
    if (text.includes("<")) {
      element.innerHTML = text;
    } else {
      element.textContent = text;
    }
  });
  languageButtons.forEach((button) => {
    const english = language === "en";
    button.textContent = english ? "CS" : "EN";
    button.setAttribute("aria-label", english ? "Switch to Czech" : "Přepnout do angličtiny");
    button.setAttribute("aria-pressed", String(english));
  });
  document.dispatchEvent(new CustomEvent("languagechange", { detail: language }));
}

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

let savedLanguage = "cs";
try {
  savedLanguage = localStorage.getItem(languageKey) === "en" ? "en" : "cs";
} catch (error) {
  console.error("Unable to read the saved language:", error);
}
applyLanguage(savedLanguage);

languageButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const nextLanguage = document.documentElement.lang === "en" ? "cs" : "en";
    try {
      localStorage.setItem(languageKey, nextLanguage);
    } catch (error) {
      console.error("Unable to save the selected language:", error);
    }
    applyLanguage(nextLanguage);
  });
});

// V navigaci se zvýrazní sekce, která je právě na obrazovce.
const sectionLinks = document.querySelectorAll('.site-nav a[href^="#"]');
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const link = document.querySelector(`.site-nav a[href="#${entry.target.id}"]`);
    link.classList.toggle("is-current", entry.isIntersecting);
  });
}, { rootMargin: "-45% 0px -54% 0px" });
sectionLinks.forEach((link) => sectionObserver.observe(document.querySelector(link.hash)));

const contactForm = document.querySelector(".contact-form");
const contactStatus = document.querySelector(".contact-status");

if (contactForm instanceof HTMLFormElement && contactStatus instanceof HTMLElement) {
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = contactForm.querySelector("button[type='submit']");
    if (!(submitButton instanceof HTMLButtonElement)) {
      return;
    }

    submitButton.disabled = true;
    contactStatus.hidden = true;

    try {
      const response = await fetch(contactForm.action, {
        method: contactForm.method,
        body: new FormData(contactForm),
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Form submission failed with status ${response.status}`);
      }

      contactForm.reset();
      contactStatus.textContent = document.documentElement.lang === "en"
        ? "Thank you. Your message has been sent."
        : "Děkuji. Vaše zpráva byla odeslána.";
      contactStatus.hidden = false;
    } catch (error) {
      console.error("Unable to submit the contact form:", error);
      contactStatus.textContent = document.documentElement.lang === "en"
        ? "The message could not be sent. Please try again."
        : "Zprávu se nepodařilo odeslat. Zkuste to prosím znovu.";
      contactStatus.hidden = false;
    } finally {
      submitButton.disabled = false;
    }
  });
}
