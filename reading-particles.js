const inkValues = {
  bbiyong: ["#29183f", "#45266c", "#63378b", "#8956b2"],
  gabolle: ["#102f29", "#145043", "#276c5b", "#438a74"],
  robotable: ["#422028", "#6f303b", "#914957", "#b56867"],
};

function sampleText(element, mask, bounds, fine) {
  const text = element.firstChild;
  if (!(text instanceof Text) || !text.length) return [];

  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const inset = 4;
  mask.canvas.width = Math.ceil((rect.width + inset * 2) * 2);
  mask.canvas.height = Math.ceil((rect.height + inset * 2) * 2);
  mask.scale(2, 2);
  mask.fillStyle = "#000";
  mask.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = mask.measureText(text.data);
  const range = document.createRange();
  let start = 0;
  for (const symbol of text.data) {
    range.setStart(text, start);
    start += symbol.length;
    range.setEnd(text, start);
    if (!symbol.trim()) continue;
    const glyph = range.getBoundingClientRect();
    const baseline = glyph.top - rect.top + (glyph.height + ascent - descent) / 2;
    mask.fillText(symbol, glyph.left - rect.left + inset, baseline + inset);
  }

  const { width, height } = mask.canvas;
  const { data } = mask.getImageData(0, 0, width, height);
  const points = [];
  const step = fine ? 2 : Math.round(Math.max(4, parseFloat(style.fontSize) * .072));
  const originX = rect.left - bounds.left - inset;
  const originY = rect.top - bounds.top - inset;
  for (let y = 1; y < height; y += step) {
    for (let x = 1; x < width; x += step) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha < (fine ? 64 : 104)) continue;
      const seed = Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
      const mixed = Math.imul(seed ^ (seed >>> 15), 2246822519);
      const random = (mixed >>> 0) / 4294967296;
      const vertical = ((mixed >>> 12) & 1023) / 1024;
      const wobble = fine ? .14 : 1.22;
      const radius = step * (fine ? .32 : .30) * (.77 + random * .48) * (alpha > 218 ? 1 : .76);
      points.push({
        x: originX + x / 2 + (random - .5) * wobble,
        y: originY + y / 2 + (vertical - .5) * wobble,
        radius,
        tone: random < (fine ? .70 : .49) ? 0 : random < .76 ? 1 : random < .92 ? 2 : 3,
      });
    }
  }
  return points;
}

export function createReadingHeading(page, reading, dividers, reducedMotion) {
  const canvas = page.querySelector(".reading-heading-particles");
  const ink = canvas.getContext("2d");
  const mask = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!ink || !mask) return () => {};

  const title = reading.querySelector("h1");
  const labels = [...page.querySelectorAll(".home-name, .project, .reading-meta span")];
  const forcedColors = matchMedia("(forced-colors: active)");
  let reveal;
  let headingSize = "";
  let headingKey = "";

  function measureHeading() {
    const { width, height } = title.getBoundingClientRect();
    return [width, height].join("|");
  }

  function render(animate = false) {
    reveal?.cancel();
    if (reading.hidden || forcedColors.matches) {
      canvas.hidden = true;
      delete page.dataset.particleHeading;
      return;
    }

    const bounds = page.getBoundingClientRect();
    const scale = Math.min(devicePixelRatio || 1, 2);
    const bottom = dividers.at(-1).getBoundingClientRect().bottom - bounds.top;
    const { width, height: titleHeight } = title.getBoundingClientRect();
    const key = [page.dataset.project, width, titleHeight, bounds.width, bottom, scale].join("|");
    if (key !== headingKey) {
      if (!paint(bounds, scale, Math.ceil(bottom + 7))) {
        canvas.hidden = true;
        delete page.dataset.particleHeading;
        return;
      }
      headingKey = key;
    }

    canvas.hidden = false;
    page.dataset.particleHeading = "";
    if (animate && !reducedMotion.matches) {
      reveal = canvas.animate(
        [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
        { delay: 115, duration: 335, easing: "ease-out", fill: "backwards" },
      );
    }
  }

  function paint(bounds, scale, height) {
    const palette = inkValues[page.dataset.project];
    const titlePoints = sampleText(title, mask, bounds, false);
    const labelPoints = labels.flatMap((label) => sampleText(label, mask, bounds, true));
    if (!titlePoints.length || !labelPoints.length) return false;
    headingSize = measureHeading();
    canvas.width = Math.ceil(bounds.width * scale);
    canvas.height = Math.ceil(height * scale);
    canvas.style.height = `${height}px`;
    ink.setTransform(scale, 0, 0, scale, 0, 0);
    const buckets = palette.map(() => []);
    for (const point of titlePoints) buckets[point.tone].push(point);
    for (const point of labelPoints) buckets[point.tone].push(point);
    buckets.forEach((points, index) => {
      ink.fillStyle = palette[index];
      ink.beginPath();
      for (const { x, y, radius } of points) {
        ink.moveTo(x + radius, y);
        ink.arc(x, y, radius, 0, 2 * Math.PI);
      }
      ink.fill();
    });
    return true;
  }

  const headingObserver = new ResizeObserver(() => {
    if (!reading.hidden && headingSize !== measureHeading()) render();
  });
  headingObserver.observe(title);
  window.addEventListener("resize", () => render());
  forcedColors.addEventListener("change", () => render());
  document.fonts?.addEventListener("loadingdone", () => {
    headingKey = "";
    if (!reading.hidden) render();
  });
  return render;
}
