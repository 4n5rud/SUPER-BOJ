export function isFirefox(): boolean {
  const api = Reflect.get(globalThis, 'browser') as typeof chrome | undefined;
  return api?.runtime?.getURL('')?.startsWith('moz-extension://') ?? false;
}

export function extensionApi(): typeof chrome {
  // Firefox exposes promise APIs under browser; Chrome 116 uses chrome.
  return isFirefox() ? Reflect.get(globalThis, 'browser') as typeof chrome : chrome;
}
