/* ============================================================
   Contact pop-up -> Thank-you pop-up

   Opened by the five triggers marked [data-opens-contact]:
     CONTACT (header menu), CONTACT (footer menu),
     REQUEST A CONSULTATION (hero), REQUEST A CONSULTATION (closing CTA),
     ASK ABOUT THE CHRONON STANDARD.

   Redesigned per the "Contact Modal" handoff spec (13 Sep 2026): a 544px
   four-field form that replaces the old 300x285 placeholder. Kept from the
   previous implementation, unchanged: native <dialog> + showModal(), the
   click-outside guard (with its (0,0) synthetic-click exception for
   keyboard activation), and the "prototype only" no-network submit.

   Added per spec: a close button, Escape routed through the same animated
   close as every other dismissal, a focus trap, an explicit initial focus
   on the panel itself (rather than the native default of the first field),
   animated open/close/cross-fade, and inline validation that reuses the
   helper slot for error text.
   ============================================================ */
(function () {
  'use strict';

  var contact = document.getElementById('contact-dialog');
  var thanks  = document.getElementById('thanks-dialog');
  if (!contact) return;

  var form = contact.querySelector('.contact-form');
  var openers = document.querySelectorAll('[data-opens-contact]');
  var dialogs = thanks ? [contact, thanks] : [contact];

  var reduceMotion = !!(window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var CLOSE_MS = reduceMotion ? 0 : 150;
  var SWAP_MS  = reduceMotion ? 0 : 200;

  var lastTrigger = null;

  /* --- Open / close, animated -----------------------------------------
     A <dialog> is display:none until showModal() runs, so it must already
     be painted before adding .is-open can trigger a transition — the
     getBoundingClientRect() forces that paint, and the rAF after it defers
     the class add to the next frame. Closing runs the reverse: fade out
     first, THEN call the real .close(), so the exit animation is visible
     instead of the box vanishing instantly (native close() is
     synchronous).

     pendingOpenFrame tracks that deferred rAF per dialog so a close() (or
     Escape) arriving before it has fired can cancel it — otherwise the
     stale callback still runs and re-adds .is-open right after close()
     removed it, leaving the dialog stuck mid-state for its next open.
     ------------------------------------------------------------------- */
  var pendingOpenFrame = new WeakMap();

  function cancelPendingOpen(dialog) {
    var frame = pendingOpenFrame.get(dialog);
    if (frame) {
      cancelAnimationFrame(frame);
      pendingOpenFrame.delete(dialog);
    }
  }

  function open(dialog) {
    if (!dialog) return;
    cancelPendingOpen(dialog);
    dialog.classList.remove('is-closing', 'is-swap', 'is-open');
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    dialog.getBoundingClientRect();
    pendingOpenFrame.set(dialog, requestAnimationFrame(function () {
      pendingOpenFrame.delete(dialog);
      dialog.classList.add('is-open');
    }));
    // Focus lands on the panel itself, not the first field — see the
    // accessibility notes in the spec. tabindex="-1" makes it focusable.
    dialog.focus();
  }

  function close(dialog) {
    if (!dialog || !dialog.open) return;
    cancelPendingOpen(dialog);
    dialog.classList.remove('is-open');
    dialog.classList.add('is-closing');
    window.setTimeout(function () {
      dialog.classList.remove('is-closing');
      dialog.close();
    }, CLOSE_MS);
  }

  /* Request -> Sent: the two panels cross-fade at 200ms instead of the
     normal 250ms entrance / 150ms exit, and neither one rises — a flat
     cross-fade, per the spec's motion table. */
  function swap(from, to) {
    if (!to) { close(from); return; }
    cancelPendingOpen(from);
    cancelPendingOpen(to);
    from.classList.add('is-swap');
    to.classList.add('is-swap');
    from.classList.remove('is-open');
    to.classList.remove('is-open');
    if (typeof to.showModal === 'function') to.showModal();
    else to.setAttribute('open', '');
    to.getBoundingClientRect();
    pendingOpenFrame.set(to, requestAnimationFrame(function () {
      pendingOpenFrame.delete(to);
      to.classList.add('is-open');
    }));
    to.focus();
    window.setTimeout(function () {
      from.classList.remove('is-swap', 'is-closing');
      to.classList.remove('is-swap');
      from.close();
    }, SWAP_MS);
  }

  /* --- Per-dialog wiring ------------------------------------------------
     Factored into one function (rather than inlined in a loop) so every
     listener closes cleanly over its own `dialog`, not the loop variable.
     ----------------------------------------------------------------- */
  function wireDialog(dialog) {
    /* Dismiss on a click outside the box.

       The panel fills the dialog's content box exactly (the dialog itself
       has no padding), so a click inside always targets the panel or one
       of its children — only a click on the backdrop targets the dialog
       element. Checking the target first matters: a button activated by
       keyboard fires a click reporting coordinates (0, 0), which a
       coordinates-only test would read as "outside" and would dismiss the
       box on anyone pressing Enter to submit. */
    dialog.addEventListener('click', function (event) {
      if (event.target !== dialog) return;
      var r = dialog.getBoundingClientRect();
      var outside = event.clientX < r.left || event.clientX > r.right ||
                    event.clientY < r.top  || event.clientY > r.bottom;
      if (outside) close(dialog);
    });

    /* Escape fires 'cancel' before the browser's own instant close. Stop
       that default and route through the same animated close instead, so
       Esc gets the fade-out too. */
    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      close(dialog);
    });

    /* Return focus to whatever opened the dialog. Native <dialog> does
       this automatically in current browsers when close() runs with focus
       still inside it, but the trigger can change between opens (five
       different buttons), so this is a deliberate belt-and-suspenders. */
    dialog.addEventListener('close', function () {
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });

    /* Focus trap: keeps Tab / Shift+Tab cycling inside whichever dialog is
       open, rather than escaping into the page behind the scrim. */
    dialog.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var items = focusableIn(dialog);
      if (!items.length) { event.preventDefault(); return; }
      var first = items[0];
      var last  = items[items.length - 1];
      var active = document.activeElement;
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    });

    var closeBtn = dialog.querySelector('[data-dialog-close]');
    if (closeBtn) closeBtn.addEventListener('click', function () { close(dialog); });
  }

  function focusableIn(dialog) {
    var selector = 'a[href], button:not([disabled]), input:not([disabled]), ' +
      'textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
    var all = Array.prototype.slice.call(dialog.querySelectorAll(selector));
    return all.filter(function (el) { return el.offsetParent !== null; });
  }

  for (var d = 0; d < dialogs.length; d++) wireDialog(dialogs[d]);

  for (var i = 0; i < openers.length; i++) {
    openers[i].addEventListener('click', function (event) {
      event.preventDefault();
      lastTrigger = event.currentTarget;
      open(contact);
    });
  }

  /* --- Validation ---------------------------------------------------
     `novalidate` on the form (in the markup) only suppresses the browser's
     own bubble UI — the Constraint Validation API used below still runs
     normally, which is exactly why this pairing is the standard way to
     get custom-styled validation without losing native rules like
     `required` and `type="email"`.
     ----------------------------------------------------------------- */
  if (form) {
    var fields = Array.prototype.slice.call(form.querySelectorAll('.field'));

    function fieldControl(field) {
      return field.querySelector('.field-input, .field-textarea');
    }

    function validate(field) {
      var control = fieldControl(field);
      var helper  = field.querySelector('.field-helper');
      if (!control) return true;

      var valid = control.checkValidity();
      field.classList.toggle('has-error', !valid);
      control.setAttribute('aria-invalid', valid ? 'false' : 'true');

      if (helper) {
        if (valid) {
          helper.textContent = helper.getAttribute('data-default-text') || '';
        } else if (control.validity.valueMissing) {
          helper.textContent = 'This field is required.';
        } else if (control.validity.typeMismatch) {
          helper.textContent = 'Enter a valid email address.';
        } else {
          helper.textContent = 'Check this field and try again.';
        }
      }
      return valid;
    }

    for (var f = 0; f < fields.length; f++) {
      (function (field) {
        var control = fieldControl(field);
        if (control) control.addEventListener('blur', function () { validate(field); });
      })(fields[f]);
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var allValid = true;
      for (var v = 0; v < fields.length; v++) {
        if (!validate(fields[v])) allValid = false;
      }
      if (!allValid) {
        var firstInvalid = form.querySelector('.has-error .field-input, .has-error .field-textarea');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // Prototype: nothing is sent and nothing is kept.
      form.reset();
      for (var c = 0; c < fields.length; c++) {
        fields[c].classList.remove('has-error');
        var helper = fields[c].querySelector('.field-helper');
        if (helper) helper.textContent = helper.getAttribute('data-default-text') || '';
      }

      swap(contact, thanks);
    });
  }
})();
