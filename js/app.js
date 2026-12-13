// The page: renders the study's results and keeps the explorer's view.
// The page's own controls and the assistant's website_show_on_page action both call
// App.page.setView, so they follow one set of rules.
import { Desk } from "./desk.js";

function el(doc, tag, props = {}, children = []) {
  const node = doc.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "className") {
      node.className = value;
    } else if (key === "text") {
      node.textContent = value;
    } else {
      node.setAttribute(key, value);
    }
  }
  for (const child of children) {
    node.append(child);
  }
  return node;
}

function clear(node) {
  while (node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function signed(value) {
  return value > 0 ? `+${value}` : `${value}`;
}

/**
 * One page object per page load. It holds the explorer's view and renders it.
 */
export class Page {
  constructor(doc) {
    this.doc = doc;
    this.view = { fieldSet: "plantdoc", metric: "accuracy", highlight: [] };
    this.version = 0;
  }

  /** A plain copy of what the visitor sees, for the assistant. */
  getState() {
    const ranking = Desk.ranking(this.view.fieldSet, this.view.metric);
    return {
      version: this.version,
      explorer: {
        fieldSet: this.view.fieldSet,
        fieldSetName: Desk.fieldSet(this.view.fieldSet).name,
        metric: this.view.metric,
        highlightedMethods: [...this.view.highlight],
        topThree: ranking.rows.slice(0, 3).map((row) => `${row.rank}. ${row.method} ${row.value}`),
      },
      pageSections: {
        explorer: "#explorer",
        claims: "#claims",
        audit: "#audit",
        datasets: "#datasets",
        assistant: "#assistant",
      },
      links: {
        ...Desk.STUDY.links,
        statisticsHelp: "https://endpoint-primer.pages.dev/",
      },
    };
  }

  /**
   * Change the explorer: which field set, which metric, which methods to highlight.
   * Refuses unknown names without changing anything.
   */
  setView(args = {}) {
    const fieldSet = args.fieldSet ?? this.view.fieldSet;
    const metric = args.metric ?? this.view.metric;
    const highlight = args.highlight ?? this.view.highlight;
    if (!Desk.fieldSet(fieldSet)) {
      return { ok: false, field: "fieldSet", reason: `Unknown field set "${fieldSet}".` };
    }
    if (!Desk.METRICS.includes(metric)) {
      return { ok: false, field: "metric", reason: `Unknown metric "${metric}". Use accuracy or balanced.` };
    }
    const known = new Set(Desk.methodNames());
    const bad = highlight.find((method) => !known.has(method));
    if (bad) {
      return { ok: false, field: "highlight", reason: `Unknown method "${bad}".` };
    }
    this.view = { fieldSet, metric, highlight: [...new Set(highlight)] };
    this.version += 1;
    this.renderExplorer();
    return { ok: true, ...this.getState() };
  }

  render() {
    this.renderHeadline();
    this.renderExplorer();
    this.renderClaims();
    this.renderAudit();
    this.renderDatasets();
    this.wireControls();
  }

  renderHeadline() {
    const base = Desk.accuracy({ methods: [Desk.BASELINE], fieldSets: ["pv_test_2k", "plantdoc"] }).rows[0].values;
    const lab = base.pv_test_2k.split(" ")[0];
    const field = base.plantdoc.split(" ")[0];
    const setText = (id, text) => {
      const node = this.doc.getElementById(id);
      if (node) {
        node.textContent = text;
      }
    };
    setText("lab-score", lab);
    setText("field-score", field);
    setText("drop-score", `−${(Number(lab) - Number(field)).toFixed(1)} pts`);
    const box = this.doc.getElementById("headline");
    if (!box) {
      return;
    }
    const audit = Desk.copyAudit().counts;
    const cards = [
      ["+23.5", "−10.8", "DINOv2-L probe", "gains on PlantDoc, loses on apple"],
      ["+41.5", "−14.3", "SigLIP2 zero-shot", "gains on PlantDoc, loses on potato"],
      ["+4.5", "−8.8", "3 augmentations", "gain on PlantDoc, lose on tomato"],
      [String(audit.copiesFlaggedByAnyRule), `of ${audit.tomatoPhotos}`, "tomato photos", "are near-copies of PlantDoc"],
    ];
    clear(box);
    cards.forEach(([up, down, title, label], index) => {
      const card = el(this.doc, "div", { className: "stat rise" }, [
        el(this.doc, "p", { className: "stat-nums" }, [
          el(this.doc, "strong", { className: "up", text: up }),
          el(this.doc, "strong", { className: "down", text: down }),
        ]),
        el(this.doc, "p", { className: "stat-title", text: title }),
        el(this.doc, "span", { text: label }),
      ]);
      card.style.setProperty("--d", String(4 + index));
      if (index === cards.length - 1) {
        card.classList.add("audit");
      }
      box.append(card);
    });
  }

  renderExplorer() {
    const select = this.doc.getElementById("field-set");
    if (select && select.value !== this.view.fieldSet) {
      select.value = this.view.fieldSet;
    }
    for (const metric of Desk.METRICS) {
      const radio = this.doc.getElementById(`metric-${metric}`);
      if (radio) {
        radio.checked = this.view.metric === metric;
      }
    }
    const body = this.doc.getElementById("ranking-body");
    const caption = this.doc.getElementById("ranking-caption");
    if (!body) {
      return;
    }
    const ranking = Desk.ranking(this.view.fieldSet, this.view.metric);
    const set = Desk.fieldSet(this.view.fieldSet);
    if (caption) {
      caption.textContent = `${set.name}: ${set.images.toLocaleString("en-US")} photos, ${set.classes} classes, chance ${set.chancePercent}%. ${this.view.metric === "balanced" ? "Balanced accuracy" : "Mapped accuracy"}, mean ± sd over 3 seeds.`;
    }
    clear(body);
    for (const [index, row] of ranking.rows.entries()) {
      const isBaseline = row.method === Desk.BASELINE;
      const isHighlighted = this.view.highlight.includes(row.method);
      const bar = el(this.doc, "span", { className: "bar" });
      bar.style.width = `${Math.max(0, Math.min(100, row.mean))}%`;
      bar.style.setProperty("--i", String(index));
      const tr = el(this.doc, "tr", { className: [isBaseline ? "baseline" : "", isHighlighted ? "highlight" : ""].join(" ").trim() }, [
        el(this.doc, "td", { text: String(row.rank) }),
        el(this.doc, "th", { scope: "row", text: row.method + (isBaseline ? " (baseline)" : "") }),
        el(this.doc, "td", { className: "barcell" }, [bar, el(this.doc, "span", { className: "barlabel", text: row.value })]),
        el(this.doc, "td", { className: row.vsBaseline > 0 ? "pos" : row.vsBaseline < 0 ? "neg" : "", text: isBaseline ? "—" : signed(row.vsBaseline) }),
      ]);
      body.append(tr);
    }
  }

  renderClaims() {
    const body = this.doc.getElementById("claims-body");
    if (!body) {
      return;
    }
    const { rows, effects } = Desk.claims();
    const sets = ["plantdoc", "apple_pp21", "tomato_clean", "potato_tz"];
    clear(body);
    for (const effect of effects) {
      const cells = sets.map((id) => {
        const claim = rows.find((row) => row.effect === effect && row.fieldSet === id);
        const cls = claim.verdict === "gain" ? "pos" : claim.verdict === "loss" ? "neg" : "ns";
        return el(this.doc, "td", { className: cls }, [
          el(this.doc, "strong", { text: signed(claim.gain) }),
          el(this.doc, "small", { text: ` [${claim.ciLow}, ${claim.ciHigh}]${claim.verdict === "not significant" ? " n.s." : ""}` }),
        ]);
      });
      body.append(el(this.doc, "tr", {}, [el(this.doc, "th", { scope: "row", text: effect }), ...cells]));
    }
  }

  renderAudit() {
    const box = this.doc.getElementById("audit-text");
    if (!box) {
      return;
    }
    const audit = Desk.copyAudit();
    clear(box);
    box.append(
      el(this.doc, "p", { className: "lead", text: audit.summary }),
      el(this.doc, "p", { text: audit.method }),
      el(this.doc, "p", { text: audit.consequence }),
    );
  }

  renderDatasets() {
    const body = this.doc.getElementById("datasets-body");
    if (!body) {
      return;
    }
    clear(body);
    for (const set of Desk.FIELD_SETS) {
      const link = el(this.doc, "a", { href: set.source, rel: "noopener", text: "source" });
      body.append(el(this.doc, "tr", {}, [
        el(this.doc, "th", { scope: "row", text: set.name }),
        el(this.doc, "td", { text: set.kind }),
        el(this.doc, "td", { text: set.images.toLocaleString("en-US") }),
        el(this.doc, "td", { text: String(set.classes) }),
        el(this.doc, "td", {}, [link]),
      ]));
    }
  }

  wireControls() {
    const select = this.doc.getElementById("field-set");
    if (select && !select.dataset.wired) {
      select.dataset.wired = "1";
      for (const set of Desk.FIELD_SETS) {
        select.append(el(this.doc, "option", { value: set.id, text: set.name }));
      }
      select.value = this.view.fieldSet;
      select.addEventListener("change", () => this.setView({ fieldSet: select.value }));
    }
    for (const metric of Desk.METRICS) {
      const radio = this.doc.getElementById(`metric-${metric}`);
      if (radio && !radio.dataset.wired) {
        radio.dataset.wired = "1";
        radio.addEventListener("change", () => {
          if (radio.checked) {
            this.setView({ metric });
          }
        });
      }
    }
    const reset = this.doc.getElementById("clear-highlight");
    if (reset && !reset.dataset.wired) {
      reset.dataset.wired = "1";
      reset.addEventListener("click", () => this.setView({ highlight: [] }));
    }
  }
}

export class App {
  static page = null;
}

if (typeof document !== "undefined") {
  App.page = new Page(document);
  App.page.render();
}
