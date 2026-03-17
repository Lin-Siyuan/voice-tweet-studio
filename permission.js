// permission.js
// Requests microphone access on behalf of the extension
navigator.mediaDevices.getUserMedia({ audio: true })
  .then(stream => {
    // Success! Stop the stream immediately, we just needed the permission granted.
    stream.getTracks().forEach(track => track.stop());

    // Tell the background script we got permission, so it can close this tab
    chrome.runtime.sendMessage({ type: 'PERMISSION_GRANTED' });

    // Just in case the background script fails to close it, close ourselves
    window.close();
  })
  .catch(err => {
    console.error('Permission denied:', err);
    document.body.innerHTML = `
            <h1 style="color: #F4212E">Permission Denied</h1>
            <p style="color: #8899A6; max-width: 400px; line-height: 1.5;">
                We cannot record your voice without microphone access.<br><br>
                Please change your site settings for this extension to Allow, then try again.
            </p>
        `;
    chrome.runtime.sendMessage({ type: 'PERMISSION_DENIED' });
  });
