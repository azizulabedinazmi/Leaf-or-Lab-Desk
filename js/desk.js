// The study's facts and the look-ups both the page and the agents use.
// This module never touches the page, so the bridge frame can import it too.
import { RESULTS } from "./results-data.js";

const REPO = "https://github.com/azizulabedinazmi/Leaf-or-Lab";

/**
 * Read-only access to the Leaf or Lab results. Every number comes from
 * js/results-data.js, which is generated from the study's published CSV files.
 */
export class Desk {
  static STUDY = {
    title: "One Field Set Is Not Enough: Lab-to-Field Conclusions for PlantVillage Models Change with the Test Set",
    shortTitle: "Leaf or Lab?",
    author: "Azizul Abedin Azmi",
    status: "Independent research by Azizul Abedin Azmi. Not affiliated with the dataset owners; a research resource, not an agronomic or diagnostic tool.",
    question: "Plant disease models trained on PlantVillage lab photos score about 99% in the lab. Do conclusions about which fix helps in the field hold when the field test set changes?",
    answer: "Often not. Gains measured on PlantDoc reverse on other field sets, beyond bootstrap noise after Holm correction.",
    setup: [
      "Training data: PlantVillage, 54,305 leaf photos, 38 classes, 14 crops, on a leak-free grouped split.",
      "Metric: accuracy with predictions restricted to the classes present in each field set (mapped accuracy).",
      "Seeds: 3. Values are mean ± standard deviation over seeds, in percent.",
      "Claims are tested with a paired bootstrap; p-values are Holm-corrected.",
    ],
    links: {
      repository: REPO,
      paperPdf: `${REPO}/blob/main/paper/main.pdf`,
      resultsFolder: `${REPO}/tree/main/results`,
      notebooks: `${REPO}/tree/main/notebooks`,
    },
    license: "Code MIT; documents and figures CC BY 4.0.",
  };

  static FIELD_SETS = [
    { id: "plantdoc", name: "PlantDoc", kind: "field", crops: "many (web photos)", images: 2578, classes: 28, chancePercent: 3.6, source: "https://github.com/pratikkayal/PlantDoc-Dataset" },
    { id: "apple_pp21", name: "Plant Pathology 2021 (apple orchards)", kind: "field", crops: "apple", images: 2000, classes: 4, chancePercent: 25, source: "https://www.kaggle.com/competitions/plant-pathology-2021-fgvc8" },
    { id: "tomato_clean", name: "Tomato, Pakistan 2026 (PlantDoc copies removed)", kind: "field", crops: "tomato", images: 480, classes: 6, chancePercent: 16.7, source: "https://doi.org/10.17632/3mbnb82mxd" },
    { id: "tomato_clean_phone", name: "Tomato, Pakistan 2026 (phone photos only, copies removed)", kind: "field", crops: "tomato", images: 210, classes: 6, chancePercent: 16.7, source: "https://doi.org/10.17632/3mbnb82mxd" },
    { id: "potato_tz", name: "Potato, Tanzania", kind: "field", crops: "potato", images: 1500, classes: 3, chancePercent: 33.3, source: "https://doi.org/10.5281/zenodo.8286529" },
    { id: "pv_test_2k", name: "PlantVillage lab test (2,000 held-out photos)", kind: "lab", crops: "14 crops", images: 2000, classes: 38, chancePercent: 2.6, source: "https://www.kaggle.com/datasets/abdallahalidev/plantvillage-dataset" },
  ];

  static METRICS = ["accuracy", "balanced"];

  static BASELINE = "ResNet-50";

  /** Every method name, in the study's table order. */
  static methodNames() {
    return RESULTS.accuracy.map((row) => row.method);
  }

  /** Every field set id. */
  static fieldSetIds() {
    return Desk.FIELD_SETS.map((set) => set.id);
  }

  static fieldSet(id) {
    return Desk.FIELD_SETS.find((set) => set.id === id) || null;
  }

  static table(metric) {
    return metric === "balanced" ? RESULTS.balancedAccuracy : RESULTS.accuracy;
  }

  static refuseUnknown(methods, fieldSets) {
    const knownMethods = new Set(Desk.methodNames());
    const badMethod = (methods || []).find((method) => !knownMethods.has(method));
    if (badMethod) {
      return { ok: false, field: "methods", reason: `There is no method called "${badMethod}". Known methods: ${Desk.methodNames().join("; ")}.` };
    }
    const badSet = (fieldSets || []).find((id) => !Desk.fieldSet(id));
    if (badSet) {
      return { ok: false, field: "fieldSets", reason: `There is no field set "${badSet}". Known field sets: ${Desk.fieldSetIds().join(", ")}.` };
    }
    return null;
  }

  /** The study summary, field sets, method list and the headline numbers. */
  static overview() {
    const claims = RESULTS.claims;
    const flips = [...new Set(claims.map((claim) => claim.effect))].map((effect) => {
      const rows = claims.filter((claim) => claim.effect === effect);
      return {
        effect,
        gains: rows.filter((row) => row.verdict === "gain").map((row) => `${row.fieldSet} +${row.gain}`),
        losses: rows.filter((row) => row.verdict === "loss").map((row) => `${row.fieldSet} ${row.gain}`),
        notSignificant: rows.filter((row) => row.verdict === "not significant").map((row) => row.fieldSet),
      };
    });
    const baseline = RESULTS.accuracy.find((row) => row.method === Desk.BASELINE);
    return {
      study: Desk.STUDY,
      fieldSets: Desk.FIELD_SETS,
      methods: Desk.methodNames(),
      baseline: Desk.BASELINE,
      headline: {
        labToField: `${Desk.BASELINE}: ${baseline.values.pv_test_2k.mean}% on the PlantVillage lab test, ${baseline.values.plantdoc.mean}% on PlantDoc field photos.`,
        claimsThatFlip: flips,
        tomatoCopies: `${RESULTS.copyCounts.copy} of ${RESULTS.copyCounts.n_tomato} tomato photos are near-copies of PlantDoc images.`,
        withinCrop: "Scored within each crop's own classes, the DINOv2-L probe's PlantDoc gain is -0.5 points: it recognises crops, not diseases.",
      },
    };
  }

  /**
   * Accuracy for some methods on some field sets.
   * :param args: {methods?, fieldSets?, metric?}. Empty lists mean all.
   */
  static accuracy(args = {}) {
    const methods = args.methods && args.methods.length ? args.methods : Desk.methodNames();
    const fieldSets = args.fieldSets && args.fieldSets.length ? args.fieldSets : Desk.fieldSetIds();
    const metric = args.metric || "accuracy";
    const refusal = Desk.refuseUnknown(methods, fieldSets);
    if (refusal) {
      return refusal;
    }
    const table = Desk.table(metric);
    return {
      ok: true,
      metric: metric === "balanced" ? "balanced accuracy (mean of per-class recall), percent" : "mapped accuracy, percent",
      note: "mean ± standard deviation over 3 seeds",
      rows: methods.map((method) => {
        const row = table.find((entry) => entry.method === method);
        return {
          method,
          values: Object.fromEntries(fieldSets.map((id) => [id, `${row.values[id].mean.toFixed(1)} ± ${row.values[id].sd.toFixed(1)}`])),
        };
      }),
    };
  }

  /** Methods ranked best first on one field set. */
  static ranking(fieldSet, metric = "accuracy") {
    const refusal = Desk.refuseUnknown([], [fieldSet]);
    if (refusal) {
      return refusal;
    }
    const baseline = Desk.table(metric).find((row) => row.method === Desk.BASELINE).values[fieldSet].mean;
    const rows = Desk.table(metric)
      .map((row) => ({ method: row.method, mean: row.values[fieldSet].mean, sd: row.values[fieldSet].sd }))
      .sort((a, b) => b.mean - a.mean)
      .map((row, index) => ({
        rank: index + 1,
        method: row.method,
        value: `${row.mean.toFixed(1)} ± ${row.sd.toFixed(1)}`,
        mean: row.mean,
        vsBaseline: Math.round((row.mean - baseline) * 10) / 10,
      }));
    return { ok: true, fieldSet: Desk.fieldSet(fieldSet), metric, baseline: Desk.BASELINE, rows };
  }

  /**
   * Gain of method A over method B on each field set, from the seed means.
   * These are differences of means, not bootstrap tests; claims() has the tested ones.
   */
  static compare(args) {
    const { methodA, methodB } = args;
    const metric = args.metric || "accuracy";
    const refusal = Desk.refuseUnknown([methodA, methodB], []);
    if (refusal) {
      return refusal;
    }
    const table = Desk.table(metric);
    const a = table.find((row) => row.method === methodA);
    const b = table.find((row) => row.method === methodB);
    return {
      ok: true,
      metric,
      note: "Difference of 3-seed means in points. Only the effects listed by get_claim_tests have bootstrap intervals.",
      rows: Desk.fieldSetIds().map((id) => ({
        fieldSet: id,
        [methodA]: a.values[id].mean,
        [methodB]: b.values[id].mean,
        difference: Math.round((a.values[id].mean - b.values[id].mean) * 10) / 10,
      })),
    };
  }

  /** The bootstrap-tested claims against the ResNet-50 baseline. */
  static claims(args = {}) {
    const rows = RESULTS.claims.filter((claim) =>
      (!args.effect || claim.effect === args.effect) && (!args.fieldSet || claim.fieldSet === args.fieldSet));
    return {
      ok: true,
      baseline: Desk.BASELINE,
      note: "gain = points over ResNet-50 on the same images; 95% paired-bootstrap interval; p after Holm correction; seedMin/seedMax = range over 3 seeds.",
      effects: [...new Set(RESULTS.claims.map((claim) => claim.effect))],
      rows,
    };
  }

  /** PlantDoc gains split into "knows the crop" and "knows the disease within the crop". */
  static withinCrop(args = {}) {
    const methods = args.methods && args.methods.length ? args.methods : Desk.methodNames();
    const refusal = Desk.refuseUnknown(methods, []);
    if (refusal) {
      return refusal;
    }
    return {
      ok: true,
      note: "Points over ResNet-50. plantdocCropAccuracyGain: gain in naming the crop. plantdocWithinCropGain: gain when scored only among the true crop's classes, so it measures disease recognition.",
      rows: RESULTS.withinCrop.filter((row) => methods.includes(row.method)),
    };
  }

  /** Does the method ranking on PlantDoc predict the ranking on another field set? */
  static rankAgreement() {
    return {
      ok: true,
      note: "Spearman rank correlation between the PlantDoc ranking and each other field set's ranking, with a 95% bootstrap interval. Near 0 means PlantDoc tells you nothing about the order there.",
      rows: RESULTS.rankAgreement,
    };
  }

  /** Per-class recall on the tomato and potato field sets. */
  static perClassRecall(args = {}) {
    if (args.fieldSet && !["tomato_clean", "potato_tz"].includes(args.fieldSet)) {
      return { ok: false, field: "fieldSet", reason: "Per-class recall was published only for tomato_clean and potato_tz." };
    }
    return {
      ok: true,
      note: "Recall in percent: the share of each class's photos the method labels correctly.",
      rows: RESULTS.perClassRecall.filter((row) => !args.fieldSet || row.fieldSet === args.fieldSet),
    };
  }

  /** The near-copy audit of the 2026 tomato field set. */
  static copyAudit() {
    const counts = RESULTS.copyCounts;
    return {
      ok: true,
      summary: `${counts.copy} of ${counts.n_tomato} tomato photos (${Math.round((counts.copy / counts.n_tomato) * 100)}%) are near-copies of PlantDoc images, so a model tuned on PlantDoc has partly seen this test set.`,
      method: "Every field photo was embedded with DINOv2-L and compared with every PlantDoc photo. A tomato photo counts as a copy at cosine ≥ 0.93, or ≥ 0.90 when both images have the same pixel size, plus filename and perceptual-hash matches. Pairs above the threshold were checked by eye.",
      counts: {
        tomatoPhotos: counts.n_tomato,
        copiesFlaggedByAnyRule: counts.copy,
        copiesByEmbeddingRule: counts.refined,
        copiesByFilename: counts.filename,
        copiesByPerceptualHash: counts.phash,
        cleanPhotosKept: counts.clean,
        cleanPhonePhotosKept: counts.clean_phone,
        copiesUnderStrictRule: counts.copy_strict,
      },
      consequence: "Every tomato number on this desk uses the clean subset (tomato_clean) or its phone-only part (tomato_clean_phone).",
    };
  }
}
