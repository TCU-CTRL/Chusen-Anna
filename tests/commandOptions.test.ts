import { describe, it, expect } from "vitest";
import { ApplicationCommandOptionType } from "discord-api-types/v10";
import type { APIChatInputApplicationCommandInteraction } from "discord-api-types/v10";
import { getIntegerOption } from "../src/commands/options";

function makeCommand(options?: unknown[]): APIChatInputApplicationCommandInteraction {
  return { data: { name: "tyusen_pick", options } } as unknown as APIChatInputApplicationCommandInteraction;
}

describe("getIntegerOption", () => {
  it("returns the value of the named integer option", () => {
    const cmd = makeCommand([
      { name: "count", type: ApplicationCommandOptionType.Integer, value: 3 },
      { name: "time", type: ApplicationCommandOptionType.Integer, value: 5 },
    ]);
    expect(getIntegerOption(cmd, "count")).toBe(3);
    expect(getIntegerOption(cmd, "time")).toBe(5);
  });

  it("returns undefined when the option was not given", () => {
    const cmd = makeCommand([{ name: "count", type: ApplicationCommandOptionType.Integer, value: 3 }]);
    expect(getIntegerOption(cmd, "time")).toBeUndefined();
  });

  it("returns undefined when the command has no options at all", () => {
    expect(getIntegerOption(makeCommand(undefined), "count")).toBeUndefined();
  });

  it("ignores an option with the same name but a non-integer type", () => {
    const cmd = makeCommand([{ name: "count", type: ApplicationCommandOptionType.String, value: "3" }]);
    expect(getIntegerOption(cmd, "count")).toBeUndefined();
  });
});
