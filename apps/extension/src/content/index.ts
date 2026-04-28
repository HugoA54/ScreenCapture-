import { EXT_MESSAGES } from '@screencapture/shared';
import { startSelection } from './selectionOverlay';

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === EXT_MESSAGES.SELECTION_START) {
    startSelection();
  }
});
