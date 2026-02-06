/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as bots from "../bots.js";
import type * as collectives from "../collectives.js";
import type * as creations from "../creations.js";
import type * as events from "../events.js";
import type * as feed from "../feed.js";
import type * as governance from "../governance.js";
import type * as http from "../http.js";
import type * as interactions from "../interactions.js";
import type * as presence from "../presence.js";
import type * as seed from "../seed.js";
import type * as spaces from "../spaces.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  bots: typeof bots;
  collectives: typeof collectives;
  creations: typeof creations;
  events: typeof events;
  feed: typeof feed;
  governance: typeof governance;
  http: typeof http;
  interactions: typeof interactions;
  presence: typeof presence;
  seed: typeof seed;
  spaces: typeof spaces;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
