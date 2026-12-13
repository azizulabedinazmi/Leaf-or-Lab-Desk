// Page motion: the hero meter counts, sections rise into view.
// Everything here is decoration. The page reads the same with it switched off, and
// visitors who ask for reduced motion get the final state at once.
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
root.classList.add("js");

function tween(from, to, ms, onStep) {
  return new Promise((resolve) => {
    const start = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - (1 - t) ** 3;
      onStep(from + (to - from) * eased);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}

async function runMeter() {
  const meter = document.querySelector(".meter");
  const lab = document.getElementById("lab-score");
  const field = document.getElementById("field-score");
  if (!meter || !lab || !field) {
    return;
  }
  const labValue = Number(lab.textContent);
  const fieldValue = Number(field.textContent);
  meter.style.setProperty("--lab", `${labValue}%`);
  meter.style.setProperty("--field", `${fieldValue}%`);
  if (reduce) {
    meter.classList.add("lab-done", "field-done");
    return;
  }
  lab.textContent = "0.0";
  field.textContent = labValue.toFixed(1);
  await new Promise((resolve) => setTimeout(resolve, 500));
  meter.classList.add("lab-go");
  await tween(0, labValue, 1300, (v) => { lab.textContent = v.toFixed(1); });
  meter.classList.add("lab-done");
  await new Promise((resolve) => setTimeout(resolve, 350));
  meter.classList.add("field-go");
  await tween(labValue, fieldValue, 1500, (v) => { field.textContent = v.toFixed(1); });
  meter.classList.add("field-done");
}

function revealSections() {
  const targets = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach((node) => node.classList.add("in"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
  targets.forEach((node) => observer.observe(node));
}

function trackHeader() {
  const header = document.querySelector(".top");
  if (!header) {
    return;
  }
  const update = () => header.classList.toggle("scrolled", window.scrollY > 12);
  update();
  window.addEventListener("scroll", update, { passive: true });
}

revealSections();
trackHeader();
runMeter();
