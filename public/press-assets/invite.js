/* User-initiated sharing only. No analytics, storage, network calls or contacts. */
(() => {
  'use strict';
  const preview = document.getElementById('invitation');
  const share = document.getElementById('share-invitation');
  const copy = document.getElementById('copy-invitation');
  const status = document.getElementById('share-status');
  if (!preview || !share || !copy || !status) return;
  const selectMessage = () => {
    preview.focus();
    preview.select();
    status.textContent = 'Message selected. Use your device’s Copy command, or open a draft below.';
  };
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    copy.disabled = true;
    try {
      if (!navigator.clipboard?.writeText) return selectMessage();
      await navigator.clipboard.writeText(preview.value);
      status.textContent = 'Invitation copied. Paste it where you choose.';
    } catch {
      selectMessage();
    } finally {
      copy.disabled = false;
    }
  });
  if (typeof navigator.share === 'function') {
    share.hidden = false;
    share.addEventListener('click', async () => {
      share.disabled = true;
      try {
        await navigator.share({ title: 'Try a Rize practice mission', text: preview.value });
        status.textContent = 'Sharing action finished. Delivery depends on the app you chose.';
      } catch (error) {
        status.textContent = error?.name === 'AbortError'
          ? 'Sharing cancelled. Nothing else is required.'
          : 'Sharing is unavailable here. Copy the invitation or open a draft below.';
      } finally {
        share.disabled = false;
      }
    });
  }
})();
