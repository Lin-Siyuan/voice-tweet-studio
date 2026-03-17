// inject.js - Runs in the MAIN page context (e.g. twitter.com) to bypass extension sandboxes

let mediaRecorder = null;
let recordedChunks = [];
let mediaStream = null;

window.addEventListener('message', async (event) => {
  // Only accept messages from the same window (the content script)
  if (event.source !== window || !event.data) return;

  if (event.data.type === 'VTS_START_MIC') {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStream = stream;
      mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      recordedChunks = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunks, { type: 'audio/webm' });
        const arrayBuffer = await blob.arrayBuffer();

        // Send the raw binary array buffer natively back to the content script
        window.postMessage({
          type: 'VTS_MIC_DONE',
          buffer: arrayBuffer
        }, '*', [arrayBuffer]); // Transferable for zero-copy high performance
      };

      mediaRecorder.start();
      window.postMessage({ type: 'VTS_MIC_STARTED' }, '*');
    } catch (err) {
      console.error('VTS Mic Error:', err);
      window.postMessage({ type: 'VTS_MIC_ERROR', error: err.message || err.name }, '*');
    }
  } else if (event.data.type === 'VTS_STOP_MIC') {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      if (mediaStream) {
        mediaStream.getTracks().forEach(track => track.stop());
      }
    }
  }
});
