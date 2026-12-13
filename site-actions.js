// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
import { App } from "./js/app.js";
import { Desk } from "./js/desk.js";
import { readActionDefinitions } from "./js/read-actions.js";

/**
 * The page's actions: the shared read-only look-ups, plus a read of what the explorer
 * shows and one reversible write that changes it.
 */
class SiteActions {
  static registerActions(actions) {
    for (const definition of readActionDefinitions()) {
      actions.register(definition);
    }
    actions.register(SiteActions.pageViewAction());
    actions.register(SiteActions.showOnPageAction());
  }

  static pageViewAction() {
    return {
      name: "get_page_view",
      description: "Read what the visitor's results explorer shows now (field set, metric, highlighted methods, top three) and the page's links, including the study's repository, paper and the Endpoint Primer page. Call it before you change the explorer or when the visitor says 'this table' or 'on the page'.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static showOnPageAction() {
    return {
      name: "show_on_page",
      description: "Change the results explorer on the visitor's page: pick the field set, the metric, and which methods to highlight. Call it only when the visitor asks to see or show something on the page, or to highlight methods. The visitor can change it back with the page's own controls. Returns the new view, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          fieldSet: { type: "string", enum: Desk.fieldSetIds(), description: "Field set id to show. Leave out to keep the current one." },
          metric: { type: "string", enum: Desk.METRICS, description: "accuracy or balanced. Leave out to keep the current one." },
          highlight: { type: "array", items: { type: "string", enum: Desk.methodNames() }, maxItems: 6, description: "Methods to highlight, replacing the current highlights. An empty list clears them. Leave out to keep them." },
        },
      },
      execute: (args) => App.page.setView(args),
    };
  }
}

export const registerActions = SiteActions.registerActions;
