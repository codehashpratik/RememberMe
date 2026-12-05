const listeners = new Set();
const messages = [];
let sequence = 0;

function notify() {
  listeners.forEach(listener => listener());
}

export function subscribeToMessages(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const currentMessage = () => messages[0] || null;

export function dismissMessage(id) {
  if (currentMessage()?.id !== id) return;
  messages.shift();
  notify();
}

export default function showMessage(text) {
  if (!text) return;
  messages.push({id: ++sequence, text});
  notify();
}
