if (typeof window !== "undefined" && typeof CSSStyleSheet !== "undefined") {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(CSSStyleSheet.prototype, "cssRules");
    if (descriptor && descriptor.get) {
      const originalGetter = descriptor.get;
      Object.defineProperty(CSSStyleSheet.prototype, "cssRules", {
        get() {
          try {
            return originalGetter.call(this);
          } catch {
            return [] as unknown as CSSRuleList;
          }
        },
        configurable: true,
        enumerable: true,
      });
    }
  } catch {
    // Ignora caso a redefinição de propriedade seja restrita
  }
}

export {};