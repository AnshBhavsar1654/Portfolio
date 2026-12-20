// Start expensive, one-time artwork when the visitor can see it long enough
// to read. Sample only while nearby, without adding per-frame scroll handlers.
export function onReadingPause(
  element: Element,
  prepare: () => void,
  options?: IntersectionObserverInit
) {
  let timer: number | undefined;
  let y = 0;
  const observer = new IntersectionObserver(([entry]) => {
    window.clearTimeout(timer);
    if (
      entry.isIntersecting &&
      entry.intersectionRatio >= observer.thresholds[0]
    ) {
      sample();
    }
  }, options);

  function sample() {
    y = window.scrollY;
    timer = window.setTimeout(() => {
      if (Math.abs(window.scrollY - y) > innerHeight * 0.25) {
        sample();
        return;
      }
      observer.disconnect();
      prepare();
    }, 120);
  }

  observer.observe(element);
  return () => {
    window.clearTimeout(timer);
    observer.disconnect();
  };
}
