// Copy button for the email address in the #contact section.
// Only the button is revealed here. With scripts off it stays hidden and the email link still works.
(function () {
  'use strict';

  var COPIED_TEXT = 'Email address copied';
  var FAILED_TEXT = 'Could not copy. Please select the address and copy it.';
  var MESSAGE_MS = 3000;

  var link = document.getElementById('contact-email');
  var button = document.getElementById('copy-email');
  var status = document.getElementById('copy-status');
  if (!link || !button || !status) {
    return;
  }

  // The address comes from the mailto: link, so the copied text matches the link.
  var address = (link.getAttribute('href') || '').replace(/^mailto:/i, '');

  var timer = null;
  var pressCount = 0;

  function cancelTimer() {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  button.hidden = false;

  button.addEventListener('click', function () {
    // Each press gets a number. Only the latest press may change the message.
    var press = ++pressCount;
    cancelTimer();
    status.textContent = '';

    function isLatest() {
      return press === pressCount;
    }

    function showFailed() {
      if (isLatest()) {
        status.textContent = FAILED_TEXT;
      }
    }

    function showCopied() {
      if (!isLatest()) {
        return;
      }
      status.textContent = COPIED_TEXT;
      timer = setTimeout(function () {
        if (isLatest()) {
          status.textContent = '';
          timer = null;
        }
      }, MESSAGE_MS);
    }

    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      showFailed();
      return;
    }

    var result;
    try {
      result = navigator.clipboard.writeText(address);
    } catch (error) {
      showFailed();
      return;
    }

    if (result && typeof result.then === 'function') {
      result.then(showCopied, showFailed);
    } else {
      showFailed();
    }
  });
})();
