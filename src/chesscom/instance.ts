import { createClient } from "./client";

/** One client for the whole app, so every Chess.com request goes through the same queue. */
export const chessCom = createClient();
