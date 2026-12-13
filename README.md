# Leaf or Lab Research Desk

[![Devpost](https://img.shields.io/badge/Devpost-Leaf_or_Lab_Research_Desk-003E54?logo=devpost&logoColor=white)](https://devpost.com/software/leaf-or-lab-research-desk)
[![Open Agentic Web Challenge](https://img.shields.io/badge/Hackathon-Open_Agentic_Web_Challenge-7bd88f)](https://cognizant-agenticweb.devpost.com/)
[![Submitted](https://img.shields.io/badge/Devpost-Submitted_Dec_2026-success?logo=devpost&logoColor=white)](https://devpost.com/software/leaf-or-lab-research-desk)
[![Live site](https://img.shields.io/badge/Live_site-GitHub_Pages-c8f26a?logo=github&logoColor=black)](https://azizulabedinazmi.github.io/Leaf-or-Lab-Desk/)
[![Spec](https://img.shields.io/badge/Agentic_Web_spec-profile_0.3-2f6b3a)](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md)
[![Study](https://img.shields.io/badge/Study-Leaf_or_Lab-1d4a2b)](https://github.com/azizulabedinazmi/Leaf-or-Lab)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![No server](https://img.shields.io/badge/Runtime-in_browser,_no_server-555)](runtime/)

An open agentic website for the [Leaf or Lab](https://github.com/azizulabedinazmi/Leaf-or-Lab) study: plant disease
classifiers trained on PlantVillage lab photos, tested on four field photo sets. People can explore every result
table, and an agent network that runs in the browser answers questions from those tables. It can set the page's
results explorer for the visitor, and asks a partner agentic website to explain statistics terms.

- **Live site:** https://azizulabedinazmi.github.io/Leaf-or-Lab-Desk/
- **Devpost project:** https://devpost.com/software/leaf-or-lab-research-desk
- **Hackathon:** [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)
- **Network URL:** `https://azizulabedinazmi.github.io/Leaf-or-Lab-Desk/leaf_or_lab_desk`

Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) on the
[Worldwide Agentic Web MVP specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) (profile 0.3).

![Leaf or Lab Research Desk: the lab-to-field meter, 99.4% on lab photos and 28.0% on PlantDoc field photos](docs/screenshots/1-hero.jpg)

## Screenshots

| | |
|---|---|
| ![Results explorer with two methods highlighted](docs/screenshots/2-explorer.jpg) | ![Same fix, different verdict: bootstrap-tested claims](docs/screenshots/3-claims.jpg) |
| **Results explorer.** 20 methods ranked per test set; the agent can set this view. | **Same fix, different verdict.** Bootstrap-tested gains that reverse across field sets. |
| ![Tomato near-copy audit and the test sets](docs/screenshots/4-audit-data.jpg) | ![Ask the desk: the in-browser agent network](docs/screenshots/5-assistant.jpg) |
| **Copy audit and test sets.** 350 of 830 tomato photos are near-copies of PlantDoc. | **Ask the desk.** The agent network, its partner, and bring-your-own-key settings. |
| ![For agents: network URL, manifest and action bridge](docs/screenshots/6-for-agents.jpg) | ![The site on a phone](docs/screenshots/7-mobile.jpg) |
| **For agents.** Network URL, manifest, network definition and action bridge. | **On a phone.** The same page at 390 px wide. |

## Why

A lab-trained model scores 99.4% on PlantVillage and 28.0% on PlantDoc field photos. The study shows that "which fix
helps in the field" depends on which field set you test: the DINOv2-L probe gains 23.5 points on PlantDoc and loses
10.8 on apple. A paper's tables are hard to query. This desk turns them into a site that people and other agents can
ask, with every answer tied to a published number.

## What the site publishes

| File | Role in the spec |
| --- | --- |
| [`agent-manifest.json`](agent-manifest.json) | The agent network: name, front agent, network file, router, peer policy, actions |
| [`leaf_or_lab_desk.network.json`](leaf_or_lab_desk.network.json) | Resolved network definition (built from `leaf_or_lab_desk.hocon`) |
| [`links.json`](links.json) | Publisher peer bindings (none needed) |
| [`runtime/`](runtime/) | Browser runtime that compiles and runs the network in the tab, no server |
| [`site-actions.js`](site-actions.js) | The page's functions, exposed to the agents as `website_*` tools |
| [`bridge/`](bridge/) | Action bridge: the nine read-only look-ups shared with every other agentic website |
| `agent-mcp.json`, `.well-known/` | Generated discovery files |

## The agent network

One front agent, `research_desk`, with eleven website tools and one partner:

| Tool | Effect | What it does |
| --- | --- | --- |
| `get_desk_overview` | read | Study summary, field sets, method names, headline findings, links |
| `get_accuracy` | read | Accuracy (mean ± sd over 3 seeds) for chosen methods and field sets |
| `rank_methods` | read | All 20 methods ranked on one field set, with points over ResNet-50 |
| `compare_methods` | read | Two methods side by side on every field set |
| `get_claim_tests` | read | Paired-bootstrap tests with 95% intervals and Holm-corrected p |
| `get_within_crop_gains` | read | PlantDoc gain split into "knows the crop" and "knows the disease" |
| `get_rank_agreement` | read | Does the PlantDoc ranking predict the ranking elsewhere (Spearman rho) |
| `get_per_class_recall` | read | Per-disease recall on tomato and potato |
| `get_copy_audit` | read | The near-copy audit: 350 of 830 tomato photos copy PlantDoc |
| `get_page_view` | read | What the visitor's explorer shows now |
| `show_on_page` | write | Sets the explorer's field set, metric and highlighted methods (the visitor can undo it) |
| `endpoint_primer` | partner | [Endpoint Primer](https://endpoint-primer.pages.dev/) explains a statistics term, after a consent card |

Every tool takes method and field-set names as enums from the study's own tables, so the model cannot ask about a
method that was never tested. The agent is told what the site cannot do: diagnose a plant from a photo, recommend a
treatment, or report numbers the study does not have.

## Calling this site from another agentic website

Add the network URL to an agent's `tools`, and the origin to `allowed_peers`:

```json
"allowed_peers": ["https://azizulabedinazmi.github.io"]
```

```hocon
"tools": ["https://azizulabedinazmi.github.io/Leaf-or-Lab-Desk/leaf_or_lab_desk"]
```

The calling site's visitor sees a consent card first. The network then runs in that visitor's browser, on their
model, with the nine read-only look-ups from `bridge/bridge-actions.js`. They return only the study's published
numbers, so they are shared with every origin (`"*"`). The page-only tools (`get_page_view`, `show_on_page`) are not
shared.

## Linked site

The desk calls [Endpoint Primer](https://endpoint-primer.pages.dev/), network
`https://endpoint-primer.pages.dev/endpoint_primer`, when a visitor asks what a statistics term means. The consent card
shows the partner's host and the first 140 characters of the request; **Always allow** skips the card for that host
until the page is reloaded. A request names one term, never personal details (the agent is told so, but the runtime
does not filter it, so the visitor checks it on the card). The partner's network runs in this browser on the visitor's
key, and a call costs more than the card's token estimate.

## Models and keys

The default router is hosted [Otari](https://otari.ai/) (`https://api.otari.ai/api/v1`) with model
`alibaba/qwen3.8-flash`. Visitors bring their own key in **⚙ AI model settings**; it is kept in this browser's
storage for this origin and is never sent to this site or to partner sites. Any OpenAI-compatible router that allows
browser CORS works.

**Why the demo uses Gemini, not Otari.** When I signed up, the challenge's Otari voucher had already been fully
redeemed, so my workspace had $0.00 and every request was refused with HTTP 402 ("Insufficient funds"). The site
showed that message correctly, but I could not test on Otari without credit. Testing and the demo video therefore use
Google's Gemini API on the Google AI Studio free tier: paste the key in **⚙ AI model settings** and the panel
recognises it and switches provider. No code changed, and Otari stays the default for visitors who have credit.

## Run it locally

Needs Node.js 22 or newer.

```shell
node scripts/serve.mjs . --port 8080   # serves on http://localhost:8080 with the CORS headers the spec needs
node --test "tests/*.test.mjs"    # network, actions, bridge and a scripted agent run; no LLM calls
```

To rebuild the data or the network:

```shell
node scripts/build-data.mjs ../Leaf-or-Lab/results
node <agentify-website skill>/scripts/build_network.mjs leaf_or_lab_desk.hocon --manifest agent-manifest.json
```

## Data

`js/results-data.js` is generated from the study's published CSV files (`results/14_*.csv`). Nothing is recomputed;
numbers are copied as published. No images are hosted.

## Limits

- Static hosting only. GitHub Pages sends `Access-Control-Allow-Origin: *` on every file but cannot send the
  `Content-Security-Policy` that `_headers` asks for on `runtime/sandbox-worker.js`. Hosts that read `_headers`
  (Netlify, Cloudflare Pages) apply it.
- `write` actions run without a dialog in this runtime. The only write here changes the explorer's view.
- The study is independent research and a research resource, not an agronomic or diagnostic tool.

## Credits and license

Study and site by Azizul Abedin Azmi. The browser runtime in `runtime/` comes from the
[agentic-web](https://github.com/cognizant-ai-labs/agentic-web) project (Apache-2.0, see `runtime/LICENSE.txt`).
Site code is MIT; study text and figures are CC BY 4.0.
