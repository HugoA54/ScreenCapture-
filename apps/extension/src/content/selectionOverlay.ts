import { EXT_MESSAGES } from '@screencapture/shared';

const OVERLAY_ID = 'screencapture-selection-overlay';

export function startSelection(): void {
  if (document.getElementById(OVERLAY_ID)) return;

  const overlay = document.createElement('div');
  overlay.id = OVERLAY_ID;
  Object.assign(overlay.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '2147483647',
    cursor: 'crosshair',
    background: 'rgba(7, 9, 12, 0.32)',
    backdropFilter: 'blur(1px)',
    userSelect: 'none',
  } satisfies Partial<CSSStyleDeclaration>);

  const box = document.createElement('div');
  Object.assign(box.style, {
    position: 'fixed',
    border: '2px solid #a3e635',
    boxShadow: '0 0 0 9999px rgba(7, 9, 12, 0.55), 0 0 24px rgba(163, 230, 53, 0.45)',
    background: 'rgba(163, 230, 53, 0.08)',
    pointerEvents: 'none',
    display: 'none',
  } satisfies Partial<CSSStyleDeclaration>);

  const hint = document.createElement('div');
  hint.textContent = 'Click and drag to capture · Esc to cancel';
  Object.assign(hint.style, {
    position: 'fixed',
    top: '16px',
    left: '50%',
    transform: 'translateX(-50%)',
    padding: '8px 14px',
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: '13px',
    fontWeight: '500',
    color: '#dde1ea',
    background: 'rgba(11, 14, 19, 0.92)',
    borderRadius: '999px',
    border: '1px solid rgba(163, 230, 53, 0.4)',
    boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>);

  overlay.append(box, hint);
  document.body.appendChild(overlay);

  let startX = 0;
  let startY = 0;
  let dragging = false;

  const cleanup = () => {
    overlay.remove();
    window.removeEventListener('keydown', onKeyDown, true);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      chrome.runtime.sendMessage({ type: EXT_MESSAGES.SELECTION_CANCEL });
      cleanup();
    }
  };

  overlay.addEventListener('mousedown', (e: MouseEvent) => {
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    box.style.display = 'block';
    box.style.left = `${startX}px`;
    box.style.top = `${startY}px`;
    box.style.width = '0px';
    box.style.height = '0px';
  });

  overlay.addEventListener('mousemove', (e: MouseEvent) => {
    if (!dragging) return;
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
  });

  overlay.addEventListener('mouseup', (e: MouseEvent) => {
    if (!dragging) return;
    dragging = false;
    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const width = Math.abs(e.clientX - startX);
    const height = Math.abs(e.clientY - startY);

    if (width < 6 || height < 6) {
      chrome.runtime.sendMessage({ type: EXT_MESSAGES.SELECTION_CANCEL });
      cleanup();
      return;
    }

    chrome.runtime.sendMessage({
      type: EXT_MESSAGES.SELECTION_DONE,
      payload: { x, y, width, height, devicePixelRatio: window.devicePixelRatio || 1 },
    });
    cleanup();
  });

  window.addEventListener('keydown', onKeyDown, true);
}
