// "Report a bug" form on the new tab. Submitting opens GitHub's New issue page, already
// filled in, in a new tab; the reporter checks it and presses Submit there.
// A native <dialog>: the browser keeps Tab inside it, gives focus back afterwards, and closes it on Esc
// or a click outside (closedby="any").
const bugDialog = $('bugDialog');

function openBugForm() {
  $('bugError').textContent = '';
  bugDialog.showModal();
}
$('bugBtn').addEventListener('click', openBugForm);
$('bugClose').addEventListener('click', () => bugDialog.close());
$('bugCancel').addEventListener('click', () => bugDialog.close());
bugDialog.addEventListener('close', () => {
  if (location.hash === '#report-bug') history.replaceState(null, '', location.pathname);
});
$('bugTitle').addEventListener('input', () => { $('bugError').textContent = ''; });

$('bugForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('bugTitle').value.trim();
  if (!title) { $('bugError').textContent = 'Give the bug a short title first.'; $('bugTitle').focus(); return; }
  window.burrowPage.reportBug({
    title, what: $('bugWhat').value, steps: $('bugSteps').value, includeSystem: $('bugSystem').checked,
  });
  $('bugForm').reset();
  bugDialog.close();
  pose = 'happy'; drawMochi();
  say('Thanks for helping squash bugs!', 3500, true);
  setTimeout(() => { pose = 'idle'; drawMochi(); }, 1500);
});

// Opened from the ☰ menu ("Report a bug").
if (location.hash === '#report-bug') openBugForm();
