type Disposer = () => void;

/**
 * Collects cleanup functions and disposes them in LIFO order.
 * Every LayerController and Plugin should own one.
 */
export class DisposeBag {
  private disposers: Disposer[] = [];

  /** Add a generic cleanup function */
  add(disposer: Disposer): void {
    this.disposers.push(disposer);
  }

  /** Add a DOM/Cesium event handler and track its removal */
  addEventHandler(
    target: EventTarget,
    event: string,
    handler: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions,
  ): void {
    target.addEventListener(event, handler, options);
    this.disposers.push(() =>
      target.removeEventListener(event, handler, options),
    );
  }

  /**
   * Add a Cesium removal callback.
   * Many Cesium `add*` methods return a removal function or an object
   * that can be removed via a collection's `remove()`.
   */
  addCesiumRemoval(removalFn: Disposer): void {
    this.disposers.push(removalFn);
  }

  /** Dispose all registered cleanups in LIFO order */
  dispose(): void {
    while (this.disposers.length > 0) {
      const fn = this.disposers.pop()!;
      try {
        fn();
      } catch {
        // Swallow errors during cleanup to ensure all disposers run
      }
    }
  }
}
