// Create Floating Ball
const ball = document.createElement("div");
ball.className = "image-tool-floating-ball";
ball.innerHTML = "🎨"; // Emoji icon
ball.title = "Image Tool";
document.body.appendChild(ball);

// Create Iframe Container
const iframeContainer = document.createElement("div");
iframeContainer.className = "image-tool-iframe-container";

const iframe = document.createElement("iframe");
iframe.className = "image-tool-iframe";
iframe.src = chrome.runtime.getURL("popup/popup.html");
iframeContainer.appendChild(iframe);

document.body.appendChild(iframeContainer);

// Toggle Visibility
let isVisible = false;

ball.addEventListener("click", () => {
  isVisible = !isVisible;
  if (isVisible) {
    iframeContainer.classList.add("visible");
  } else {
    iframeContainer.classList.remove("visible");
  }
});

// Optional: Listen for messages from background (e.g. shortcut)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "toggle_ui") {
    ball.click();
  }
});

// Shortcut to toggle (Shift + E)
document.addEventListener("keydown", (e) => {
  if (e.shiftKey && (e.key === "e" || e.key === "E")) {
    // Prevent default if necessary, but usually Shift+E doesn't do much on most sites
    // e.preventDefault();
    ball.click();
  }
});
