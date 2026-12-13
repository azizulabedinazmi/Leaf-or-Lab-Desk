// The read-only look-ups, described once for the page's actions and the bridge.
// They only read the study's published numbers, so they never change the page.
import { Desk } from "./desk.js";

const METHOD = { type: "string", enum: Desk.methodNames() };
const FIELD_SET = { type: "string", enum: Desk.fieldSetIds() };
const METRIC = {
  type: "string",
  enum: Desk.METRICS,
  description: "accuracy (mapped accuracy, the study's main metric) or balanced (mean per-class recall). Default accuracy.",
};

/**
 * The definitions of every read action. Each takes only names from the study's own
 * tables, as enums, so the model cannot ask about a method or a data set that was
 * never tested.
 *
 * :return: A list of action definitions without availability.
 */
export function readActionDefinitions() {
  return [
    {
      name: "get_desk_overview",
      description: "Read the study's title, author, question, answer, setup, links, every field set (id, name, images, classes, chance level, source), every method name, and the headline findings. Call it first in a turn when you need names, ids, links or the big picture.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Desk.overview(),
    },
    {
      name: "get_accuracy",
      description: "Read accuracy (mean ± sd over 3 seeds, percent) for chosen methods on chosen field sets. Empty lists mean all. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          methods: { type: "array", items: METHOD, maxItems: 20, description: "Method names from get_desk_overview. Empty for all." },
          fieldSets: { type: "array", items: FIELD_SET, maxItems: 6, description: "Field set ids. Empty for all." },
          metric: METRIC,
        },
      },
      execute: (args) => Desk.accuracy(args),
    },
    {
      name: "rank_methods",
      description: "Rank all 20 methods best first on one field set, with each method's points over the ResNet-50 baseline. Use it for 'which method is best on X'. Changes nothing on the page.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["fieldSet"],
        properties: { fieldSet: { ...FIELD_SET, description: "Field set id." }, metric: METRIC },
      },
      execute: (args) => Desk.ranking(args.fieldSet, args.metric || "accuracy"),
    },
    {
      name: "compare_methods",
      description: "Compare two methods on every field set: each one's mean and the difference A minus B in points. These are plain differences of means; only get_claim_tests has bootstrap intervals and p-values.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["methodA", "methodB"],
        properties: {
          methodA: { ...METHOD, description: "First method." },
          methodB: { ...METHOD, description: "Second method, often ResNet-50, the baseline." },
          metric: METRIC,
        },
      },
      execute: (args) => Desk.compare(args),
    },
    {
      name: "get_claim_tests",
      description: "Read the study's statistically tested claims: the gain of DINOv2-L probe, SigLIP2 SO400M zero-shot and ResNet-50 + 3 augs over ResNet-50 on each field set, with 95% paired-bootstrap interval, Holm-corrected p and verdict (gain, loss, not significant). Use it whenever someone asks whether a result is real, significant or reverses.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          effect: { type: "string", enum: ["DINOv2-L probe", "SigLIP2 SO400M zero-shot", "ResNet-50 + 3 augs"], description: "Only this effect. Leave out for all." },
          fieldSet: { type: "string", enum: ["plantdoc", "apple_pp21", "tomato_clean", "potato_tz"], description: "Only this field set. Leave out for all." },
        },
      },
      execute: (args) => Desk.claims(args),
    },
    {
      name: "get_within_crop_gains",
      description: "Split each method's PlantDoc gain into recognising the crop and recognising the disease within the crop, and list its gain on each other field set. Use it for 'does it learn diseases or crops'.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { methods: { type: "array", items: METHOD, maxItems: 20, description: "Method names. Empty for all." } },
      },
      execute: (args) => Desk.withinCrop(args),
    },
    {
      name: "get_rank_agreement",
      description: "Read how well the method ranking on PlantDoc predicts the ranking on apple, tomato and potato (Spearman rho with 95% bootstrap interval), for several subsets of methods.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Desk.rankAgreement(),
    },
    {
      name: "get_per_class_recall",
      description: "Read per-disease recall on the tomato_clean and potato_tz field sets for five methods. Use it for 'which disease does it miss'.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: { fieldSet: { type: "string", enum: ["tomato_clean", "potato_tz"], description: "Leave out for both." } },
      },
      execute: (args) => Desk.perClassRecall(args),
    },
    {
      name: "get_copy_audit",
      description: "Read the near-copy audit: how many of the 2026 tomato field photos copy PlantDoc images, by which rule, and how many clean photos remain.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Desk.copyAudit(),
    },
  ];
}
