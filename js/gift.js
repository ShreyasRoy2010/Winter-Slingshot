

const giftTrigger = document.querySelector("#giftTrigger");
const confettiLayer = document.querySelector("#giftConfetti");
const giftMessage = document.querySelector("#giftMessage");

const RIBBON_COLORS = [
  "#ff405c",
  "#ffd447",
  "#fff2c2",
  "#5ed8ff",
  "#a88cff",
  "#65e6ae",
  "#ff8b45",
  "#ff79bd",
];

function launchGiftConfetti(originX, originY) {
  confettiLayer.replaceChildren();

  const fragment = document.createDocumentFragment();

  const screenWidth = window.innerWidth;
  const screenHeight = window.innerHeight;

  for (let i = 0; i < 110; i++) {
    const ribbon = document.createElement("span");

    ribbon.className = "gift-ribbon";

    const destinationX = Math.random() * screenWidth;
    const destinationY = Math.random() * screenHeight;

    const travelX = destinationX - originX;
    const travelY = destinationY - originY;

    const spin =
      Math.round((Math.random() * 5 + 2) * 360) *
      (Math.random() < 0.5 ? -1 : 1);

    ribbon.style.left = `${originX}px`;
    ribbon.style.top = `${originY}px`;

    ribbon.style.setProperty("--travel-x", `${travelX}px`);
    ribbon.style.setProperty("--travel-y", `${travelY}px`);
    ribbon.style.setProperty("--spin", `${spin}deg`);

    ribbon.style.setProperty(
      "--ribbon-color",
      RIBBON_COLORS[
        Math.floor(Math.random() * RIBBON_COLORS.length)
      ]
    );

    ribbon.style.setProperty("--ribbon-width", `${5 + Math.random() * 5}px`);
    ribbon.style.setProperty("--ribbon-height", `${12 + Math.random() * 17}px`);
    ribbon.style.setProperty("--flight-duration", `${1.65 + Math.random() * 1.05}s`);
    ribbon.style.setProperty("--flight-delay", `${Math.random() * 180}ms`);

    fragment.appendChild(ribbon);
  }

  confettiLayer.appendChild(fragment);
}

function openSurpriseGift() {
  if (
    !giftTrigger ||
    !confettiLayer ||
    !giftMessage ||
    giftTrigger.disabled
  ) {
    return;
  }

  giftTrigger.disabled = true;

  giftTrigger.classList.remove("is-opening");
  giftMessage.classList.remove("is-visible", "is-fading");

  giftMessage.hidden = false;

  const bounds = giftTrigger.getBoundingClientRect();

  const originX = bounds.left + bounds.width / 2;
  const originY = bounds.top + bounds.height / 2;

  void giftTrigger.offsetWidth;

  giftTrigger.classList.add("is-opening");

  launchGiftConfetti(originX, originY);

  requestAnimationFrame(() => {
    giftMessage.classList.add("is-visible");
  });

  setTimeout(() => {
    giftTrigger.classList.remove("is-opening");
  }, 700);

  setTimeout(() => {
    giftMessage.classList.remove("is-visible");
    giftMessage.classList.add("is-fading");
  }, 3200);

  setTimeout(() => {
    giftMessage.hidden = true;
    giftMessage.classList.remove("is-fading");

    confettiLayer.replaceChildren();
    giftTrigger.disabled = false;
  }, 3600);
}

// Prevent the gift click from starting the main game.
if (giftTrigger) {
  giftTrigger.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    openSurpriseGift();
  });
}

// Also prevent pointer events from bubbling to the homepage.
if (giftTrigger) {
  giftTrigger.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
}
