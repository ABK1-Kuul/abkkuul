/**
 * Discovery panels are <dialog> elements, and the URL fragment says which one
 * is open. That keeps the panel, the camera, and the Back button in step.
 *
 * Each dialog carries `data-focus` (the 3D object it describes) and `data-home`
 * (the section to land on after closing a panel that was opened from a link).
 *
 * A panel can also describe several objects: an element inside it with its own
 * ID and `data-focus` is a place. Its fragment opens the panel at that object.
 */

/** The panel named in the URL, if any. */
export function selectedPanel(): HTMLDialogElement | null {
  return panelFor(window.location.hash);
}

/** The 3D object named in the URL, if any. */
export function selectedFocus(): string | undefined {
  const { hash } = window.location;
  return panelFor(hash) ? targetOf(hash)?.closest<HTMLElement>("[data-focus]")?.dataset.focus : undefined;
}

/** Opens the panel about a 3D object. */
export function openPanelFor(focusId: string) {
  const focus = `[data-focus="${CSS.escape(focusId)}"]`;
  const target = document.querySelector(`dialog ${focus}, dialog${focus}`);
  if (target) goTo(target.id);
}

/** Opens and closes dialogs to match the URL. Returns a cleanup function. */
export function startPanelNavigation() {
  const abort = new AbortController();
  const { signal } = abort;
  const panels = document.querySelectorAll<HTMLDialogElement>("dialog[data-focus]");
  /** Whether the history entry before this one is the page without a panel. */
  let canGoBack = false;
  /** The page link that opened the panel. Gets focus back afterwards. */
  let opener: HTMLElement | null = null;

  const sync = () => {
    const selected = selectedPanel();
    for (const panel of panels) if (panel !== selected) panel.close();
    if (selected) {
      const focus = selectedFocus();
      for (const place of selected.querySelectorAll<HTMLElement>("[data-focus]")) {
        const here = place.dataset.focus === focus;
        const link = place.querySelector("a");
        if (here) link?.setAttribute("aria-current", "location");
        else link?.removeAttribute("aria-current");
        // Following a fragment clears focus, so return it to the link.
        if (here && selected.open) link?.focus({ preventScroll: true });
      }
      if (!selected.open) {
        selected.showModal();
        selected.scrollTop = 0;
      }
    }
    if (!selected) {
      canGoBack = false;
      // Following a fragment clears focus, so the dialog can't restore it.
      opener?.focus({ preventScroll: true });
      opener = null;
    }
  };

  // Runs for Escape, the close button, and clicks outside alike.
  const onClose = (event: Event) => {
    const panel = event.currentTarget as HTMLDialogElement;
    if (selectedPanel() !== panel) return; // The URL has already moved on.
    if (canGoBack) window.history.back();
    else window.location.replace(panel.dataset.home ?? "#main");
  };

  const onHashChange = (event: HashChangeEvent) => {
    const cameFromPage = !panelFor(new URL(event.oldURL).hash);
    if (cameFromPage && selectedPanel()) canGoBack = true;
    sync();
  };

  const rememberOpener = (event: MouseEvent) => {
    if (selectedPanel() || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    opener = link && panelFor(link.hash) ? link : null;
  };

  document.addEventListener("click", rememberOpener, { signal });
  for (const panel of panels) {
    panel.addEventListener("close", onClose, { signal });
    panel.addEventListener(
      "click",
      (event) => {
        // The panel fills the dialog, so the dialog itself is only hit outside.
        if (event.target === panel) panel.close();
        followPanelLink(event);
      },
      { signal },
    );
  }
  window.addEventListener("hashchange", onHashChange, { signal });
  sync();

  return () => {
    abort.abort();
    for (const panel of panels) panel.close();
  };
}

/** Links between panels swap them in place, so one Back always leaves. */
function followPanelLink(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || !panelFor(link.hash)) return;
  event.preventDefault();
  goTo(link.hash.slice(1));
}

function goTo(id: string) {
  if (window.location.hash === `#${id}`) return;
  if (selectedPanel()) window.location.replace(`#${id}`);
  else window.location.hash = id;
}

const targetOf = (hash: string) =>
  hash.length > 1 ? document.getElementById(hash.slice(1)) : null;

const panelFor = (hash: string) => targetOf(hash)?.closest("dialog") ?? null;
