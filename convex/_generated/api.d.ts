/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as chat from "../chat.js";
import type * as diagnostics from "../diagnostics.js";
import type * as economy from "../economy.js";
import type * as elevenlabs from "../elevenlabs.js";
import type * as exa from "../exa.js";
import type * as game from "../game.js";
import type * as gamemaker from "../gamemaker.js";
import type * as ice from "../ice.js";
import type * as llm from "../llm.js";
import type * as model from "../model.js";
import type * as roomStore from "../roomStore.js";
import type * as rooms from "../rooms.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  chat: typeof chat;
  diagnostics: typeof diagnostics;
  economy: typeof economy;
  elevenlabs: typeof elevenlabs;
  exa: typeof exa;
  game: typeof game;
  gamemaker: typeof gamemaker;
  ice: typeof ice;
  llm: typeof llm;
  model: typeof model;
  roomStore: typeof roomStore;
  rooms: typeof rooms;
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
