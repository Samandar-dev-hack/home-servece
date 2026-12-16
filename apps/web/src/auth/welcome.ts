const KEY = 'hs.welcome';

export function markWelcome(): void {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    return;
  }
}

export function welcomePending(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function clearWelcome(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
}
