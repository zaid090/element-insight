// Injects content.js when the user clicks the extension icon
chrome.action.onClicked.addListener((tab) => {
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });
  chrome.scripting.insertCSS({
    target: { tabId: tab.id },
    files: ['overlay.css']
  });
});
