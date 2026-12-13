// The actions this site shares with other agent sites, through its action bridge.
// When another site's assistant calls this site's network, the bridge loads this file in
// a hidden frame on this site's origin. It imports only the study's data and look-ups,
// never the page script.
import { readActionDefinitions } from "../js/read-actions.js";

/**
 * Shares every read-only look-up with every site. They return only the study's
 * published numbers, which the public page and the public repository already show.
 * The page's own get_page_view and show_on_page are not shared: they belong to one
 * visitor's page.
 */
class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    for (const definition of readActionDefinitions()) {
      actions.register({
        ...definition,
        availability: "bridge",
        callerOrigins: BridgeActions.EVERY_SITE,
      });
    }
  }
}

export const registerActions = BridgeActions.registerActions;
