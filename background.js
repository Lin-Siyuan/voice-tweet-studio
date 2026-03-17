// background.js — Service Worker (MV3)
chrome.runtime.onInstalled.addListener(() => {
  console.log('Voice Tweet Studio installed');
});

// Manage the offscreen document for microphone access
let creating; // A global promise to avoid race conditions
async function setupOffscreenDocument(path) {
  // Check all windows controlled by the service worker to see if one
  // of them is the offscreen document with the given path
  const offscreenUrl = chrome.runtime.getURL(path);
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [offscreenUrl]
  });

  if (existingContexts.length > 0) {
    return;
  }

  // create offscreen document
  if (creating) {
    await creating;
  } else {
    creating = chrome.offscreen.createDocument({
      url: path,
      reasons: ['USER_MEDIA'],
      justification: 'Recording microphone audio for Voice Tweet generation'
    });
    await creating;
    creating = null;
  }
}

// Relay messages between content script and offscreen document
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // If the message is from the content script, ensure the offscreen document is ready
  if (message.type === 'START_RECORDING' || message.type === 'STOP_RECORDING') {
    setupOffscreenDocument('offscreen.html').then(() => {
      // Forward the message to the offscreen document
      chrome.runtime.sendMessage(message, response => {
        sendResponse(response);
      });
    });
    return true; // Keep the message channel open for async response
  }

  // If the offscreen document is sending the final audio blob data back,
  // we need to broadcast it to the active tab (content script)
  if (message.type === 'RECORDING_COMPLETE') {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs.length > 0) {
        chrome.tabs.sendMessage(tabs[0].id, message);
      }
    });
  }

  // Managing the fallback permission tab
  if (message.type === 'PERMISSION_GRANTED' || message.type === 'PERMISSION_DENIED') {
    // Find the permission tab and close it
    chrome.tabs.query({ url: chrome.runtime.getURL('permission.html') }, function (tabs) {
      if (tabs.length > 0) {
        chrome.tabs.remove(tabs[0].id);
      }
    });
    // Also notify the active tab that they can try recording again
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
      if (tabs.length > 0) {
        chrome.tabs.sendMessage(tabs[0].id, message);
      }
    });
  }
});
