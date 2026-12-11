// Tests for the GameMaker extension without GameMaker. Each test runs gamavas_pass.js in a fresh
// context with a page and a fake Gamavas script; GML callbacks are functions called as
// (self, other, ...args), and GML structs have "gml" keys, as in the HTML5 runner.
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { manifest, PACKAGE_DIR, packageFiles } from "../scripts/pack";

// biome-ignore lint/suspicious/noExplicitAny: stand-ins for untyped runtime values.
type Any = any;

const EXT = join(PACKAGE_DIR, "extensions/GamavasPass");
const SOURCE = readFileSync(join(EXT, "gamavas_pass.js"), "utf8");
const readJson = (path: string) => JSON.parse(readFileSync(join(PACKAGE_DIR, path), "utf8"));

const PLAYER = {
  id: "u1",
  handle: "ace",
  displayName: "Ace",
  avatarUrl: "https://media.gamavas.fun/a.png",
  email: null,
};
const OTHER = { ...PLAYER, id: "u2", handle: "bee" };
const ACHIEVEMENTS = [
  {
    key: "first-win",
    name: "First win",
    description: "Win once",
    iconUrl: null,
    xp: 50,
    unlocked: true,
    unlockedAt: "2026-11-01T00:00:00.000Z",
  },
];
const passError = (code: string, message: string) => Object.assign(new Error(message), { code });

type Behavior = {
  user?: Any;
  ready?: Promise<void>;
  signIn?: () => Promise<Any>;
  purchase?: () => Promise<boolean>;
  noSdk?: boolean;
};

/** A page running the extension. */
function page(behavior: Behavior = {}) {
  const document = Object.assign(new EventTarget(), {
    scripts: [] as Any[],
    head: { appendChild: (el: Any) => document.scripts.push(el) },
    createElement: () => ({}) as Any,
  });
  const activation = { isActive: true };
  const created: Any[] = [];
  const sdk = {
    create(options: Any) {
      const listeners = new Set<(p: Any) => void>();
      let user = behavior.user ?? null;
      const inventory = [
        { key: "gold-sword", name: "Gold sword", priceGams: 500, kind: "permanent", quantity: 0 },
        { key: "potion", name: "Potion", priceGams: 50, kind: "consumable", quantity: 3 },
      ];
      const set = (next: Any) => {
        user = next;
        for (const l of listeners) l(next);
      };
      const calls: Any[] = [];
      const record = (method: string, args: Any[]) =>
        calls.push({ method, args, active: activation.isActive });
      const pass = {
        options,
        calls,
        set,
        get user() {
          return user;
        },
        ready: behavior.ready ?? Promise.resolve(),
        onChange: (l: (p: Any) => void) => listeners.add(l),
        signIn: async (...args: Any[]) => {
          record("signIn", args);
          if (behavior.signIn) return behavior.signIn();
          set(PLAYER);
          return PLAYER;
        },
        signOut: async () => {
          record("signOut", []);
          set(null);
        },
        unlock: async (key: string, opts: Any) => {
          record("unlock", [key, opts]);
          if (key === "server-only") throw passError("forbidden", "Unlock it from your server.");
          return {
            newlyUnlocked: true,
            xpAwarded: 50,
            achievement: { key, name: "First win", iconUrl: null },
          };
        },
        achievements: async () => ACHIEVEMENTS,
        progress: async () => ({
          id: "u1",
          handle: "ace",
          xp: 1250,
          level: 4,
          title: "Adept",
          toNextLevel: 250,
        }),
        owns: async () => false,
        purchase: async () => {
          record("purchase", []);
          return behavior.purchase ? behavior.purchase() : true;
        },
        getAccessToken: async () => (user ? "token-1" : null),
        items: async () => inventory.map((i) => ({ ...i })),
        buy: async (key: string, opts: Any) => {
          record("buy", [key, opts]);
          const found = inventory.find((i) => i.key === key);
          if (found) found.quantity += opts?.quantity ?? 1;
          return true;
        },
        consume: async (key: string, quantity: number) => {
          record("consume", [key, quantity]);
          const found = inventory.find((i) => i.key === key);
          if (!found || found.quantity < quantity)
            throw passError("conflict", "The player doesn't have that many.");
          found.quantity -= quantity;
          return found.quantity;
        },
      };
      created.push(pass);
      return pass;
    },
  };
  const warnings: unknown[] = [];
  const context: Any = {
    document,
    navigator: { userActivation: activation },
    setTimeout,
    console: { ...console, warn: (...a: unknown[]) => warnings.push(a), error: () => {} },
    GamavasPass: behavior.noSdk ? undefined : sdk,
  };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(`${SOURCE}\nglobalThis.__gp = __gamavas_pass;`, context);
  return { gml: context, document, activation, created, sdk, warnings };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A GML callback: records what it was called with. */
function callback() {
  const calls: Any[] = [];
  const fn = (self: unknown, other: unknown, ...args: Any[]) => {
    calls.push({ self, other, args });
  };
  return Object.defineProperties(fn, {
    calls: { value: calls },
    result: { get: () => calls.at(-1)?.args[0] },
  }) as typeof fn & { calls: Any[]; result: Any };
}

async function started(behavior: Behavior = {}, options?: Any) {
  const p = page(behavior);
  if (options) p.gml.gamavas_init_ext("client-1", options);
  else p.gml.gamavas_init("client-1");
  await flush();
  return { ...p, pass: p.created[0] };
}

describe("starting", () => {
  test("gamavas_init creates the Gamavas client", async () => {
    const { pass, gml } = await started();
    expect(pass.options).toEqual({
      clientId: "client-1",
      issuer: "https://gamavas.fun/api/auth",
      analytics: true,
      test: false,
    });
    expect(gml.gamavas_is_ready()).toBe(true);
    expect(gml.gamavas_is_signed_in()).toBe(false);
    expect(gml.gamavas_player()).toBeUndefined();
  });

  test("gamavas_init_ext reads a GML struct of options", async () => {
    const { pass } = await started(undefined, {
      gmltest: true,
      gmlanalytics: false,
      gmlissuer: "https://staging.gamavas.fun/api/auth/",
    });
    expect(pass.options).toEqual({
      clientId: "client-1",
      issuer: "https://staging.gamavas.fun/api/auth",
      analytics: false,
      test: true,
    });
  });

  test("a second gamavas_init is ignored", async () => {
    const { gml, created } = await started();
    gml.gamavas_init("client-2");
    await flush();
    expect(created).toHaveLength(1);
  });

  test("calls before gamavas_init fail with not_initialized", () => {
    const { gml, warnings } = page();
    const cb = callback();
    gml.gamavas_progress(cb);
    expect(cb.result).toMatchObject({ gmlok: false, gmlerror: "not_initialized" });
    gml.gamavas_init("  ");
    expect(warnings).toHaveLength(1);
    gml.gamavas_owns(cb);
    expect(cb.result.gmlerror).toBe("not_initialized");
  });

  test("a remembered player is signed in once ready, and the listener hears it once", async () => {
    const { gml } = page({ user: PLAYER });
    const changed = callback();
    gml.gamavas_on_player_changed(changed);
    gml.gamavas_init("client-1");
    expect(gml.gamavas_is_ready()).toBe(false);
    await flush();
    expect(gml.gamavas_is_ready()).toBe(true);
    expect(gml.gamavas_is_signed_in()).toBe(true);
    expect(gml.gamavas_player()).toEqual({
      gmlid: "u1",
      gmlhandle: "ace",
      gmldisplayName: "Ace",
      gmlavatarUrl: PLAYER.avatarUrl,
      gmlemail: "",
    });
    expect(changed.calls).toHaveLength(1);
    expect(changed.calls[0]).toMatchObject({ self: null, other: null });
  });

  test("calls made while starting wait, then run", async () => {
    let finish!: () => void;
    const ready = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const { gml, created } = page({ ready });
    const changed = callback();
    gml.gamavas_on_player_changed(changed);
    gml.gamavas_init("client-1");
    const cb = callback();
    gml.gamavas_progress(cb);
    await flush();
    expect(cb.calls).toHaveLength(0);
    // A full-page sign-in finishing.
    created[0].set(PLAYER);
    finish();
    await flush();
    expect(cb.result).toMatchObject({ gmlok: true, gmlvalue: { gmllevel: 4 } });
    expect(changed.calls).toHaveLength(1);
  });

  test("without the script in the page, loads it from Gamavas", async () => {
    const { gml, document, sdk } = page({ noSdk: true });
    gml.gamavas_init_ext("client-1", { gmlissuer: "https://staging.gamavas.fun/api/auth" });
    for (let i = 0; i < 100 && document.scripts.length === 0; i++)
      await new Promise((r) => setTimeout(r, 50));
    expect(document.scripts[0].src).toBe("https://staging.gamavas.fun/sdk/pass.js");
    gml.GamavasPass = sdk;
    document.scripts[0].onload();
    await flush();
    expect(gml.gamavas_is_ready()).toBe(true);
    const cb = callback();
    gml.gamavas_owns(cb);
    await flush();
    expect(cb.result).toMatchObject({ gmlok: true, gmlvalue: false });
  }, 10_000);

  test("if the script can't load, calls fail with network instead of hanging", async () => {
    const { gml, document, warnings } = page({ noSdk: true });
    gml.gamavas_init("client-1");
    const cb = callback();
    gml.gamavas_progress(cb);
    for (let i = 0; i < 100 && document.scripts.length === 0; i++)
      await new Promise((r) => setTimeout(r, 50));
    document.scripts[0].onerror(new Error("offline"));
    await flush();
    expect(cb.result).toMatchObject({ gmlok: false, gmlerror: "network" });
    expect(gml.gamavas_is_ready()).toBe(true);
    expect(warnings).toHaveLength(1);
  }, 10_000);
});

describe("signing in and out", () => {
  test("opens the popup inside the click, returns the player", async () => {
    const { gml, pass } = await started();
    const changed = callback();
    gml.gamavas_on_player_changed(changed);
    const cb = callback();
    gml.gamavas_sign_in(true, cb);
    expect(pass.calls).toEqual([{ method: "signIn", args: [{ email: true }], active: true }]);
    await flush();
    expect(cb.result).toEqual({
      gmlok: true,
      gmlvalue: {
        gmlid: "u1",
        gmlhandle: "ace",
        gmldisplayName: "Ace",
        gmlavatarUrl: PLAYER.avatarUrl,
        gmlemail: "",
      },
      gmlerror: "",
      gmlmessage: "",
    });
    expect(cb.calls[0]).toMatchObject({ self: null, other: null });
    expect(changed.calls).toHaveLength(1);
    expect(gml.gamavas_is_signed_in()).toBe(true);
  });

  test("waits for the next click when the browser no longer counts this one", async () => {
    const { gml, pass, activation, document } = await started();
    activation.isActive = false;
    const cb = callback();
    gml.gamavas_sign_in(false, cb);
    await flush();
    expect(pass.calls).toHaveLength(0);
    activation.isActive = true;
    document.dispatchEvent(new Event("pointerup"));
    await flush();
    expect(cb.result.gmlok).toBe(true);
    document.dispatchEvent(new Event("pointerup"));
    await flush();
    expect(pass.calls).toHaveLength(1);
  });

  test("closing the popup comes back as an error", async () => {
    const { gml } = await started({
      signIn: () => Promise.reject(passError("popup_closed", "The player closed the popup.")),
    });
    const cb = callback();
    gml.gamavas_sign_in(false, cb);
    await flush();
    expect(cb.result).toEqual({
      gmlok: false,
      gmlvalue: undefined,
      gmlerror: "popup_closed",
      gmlmessage: "The player closed the popup.",
    });
    expect(gml.gamavas_is_signed_in()).toBe(false);
  });

  test("signing out tells the listener with undefined", async () => {
    const { gml } = await started({ user: PLAYER });
    const changed = callback();
    gml.gamavas_on_player_changed(changed);
    const cb = callback();
    gml.gamavas_sign_out(cb);
    await flush();
    expect(cb.result).toMatchObject({ gmlok: true, gmlvalue: true });
    expect(changed.calls).toEqual([{ self: null, other: null, args: [undefined] }]);
    expect(gml.gamavas_is_signed_in()).toBe(false);
  });

  test("a player change from elsewhere (late popup, other tab) reaches the listener", async () => {
    const { gml, pass } = await started({ user: PLAYER });
    const changed = callback();
    gml.gamavas_on_player_changed(changed);
    pass.set(PLAYER);
    expect(changed.calls).toHaveLength(0);
    pass.set(OTHER);
    expect(changed.calls).toHaveLength(1);
    expect(changed.calls[0].args[0].gmlhandle).toBe("bee");
  });
});

describe("achievements, progress and the store", () => {
  test("unlock", async () => {
    const { gml, pass } = await started({ user: PLAYER });
    const cb = callback();
    gml.gamavas_unlock("first-win", false, cb);
    await flush();
    expect(pass.calls.at(-1)).toMatchObject({
      method: "unlock",
      args: ["first-win", { notify: false }],
    });
    expect(cb.result.gmlvalue).toEqual({
      gmlnewlyUnlocked: true,
      gmlxpAwarded: 50,
      gmlachievement: { gmlkey: "first-win", gmlname: "First win", gmliconUrl: "" },
    });
  });

  test("a refused unlock", async () => {
    const { gml } = await started({ user: PLAYER });
    const cb = callback();
    gml.gamavas_unlock("server-only", true, cb);
    await flush();
    expect(cb.result).toMatchObject({ gmlok: false, gmlerror: "forbidden" });
  });

  test("achievements come back as an array of structs", async () => {
    const { gml } = await started({ user: PLAYER });
    const cb = callback();
    gml.gamavas_achievements(cb);
    await flush();
    expect(cb.result.gmlvalue).toEqual([
      {
        gmlkey: "first-win",
        gmlname: "First win",
        gmldescription: "Win once",
        gmliconUrl: "",
        gmlxp: 50,
        gmlunlocked: true,
        gmlunlockedAt: "2026-11-01T00:00:00.000Z",
      },
    ]);
  });

  test("progress", async () => {
    const { gml } = await started({ user: PLAYER });
    const cb = callback();
    gml.gamavas_progress(cb);
    await flush();
    expect(cb.result.gmlvalue).toMatchObject({
      gmlxp: 1250,
      gmllevel: 4,
      gmltitle: "Adept",
      gmltoNextLevel: 250,
    });
  });

  test("owns and purchase", async () => {
    const { gml, pass } = await started({ user: PLAYER });
    const owns = callback();
    gml.gamavas_owns(owns);
    const bought = callback();
    gml.gamavas_purchase(bought);
    expect(pass.calls.at(-1)).toEqual({ method: "purchase", args: [], active: true });
    await flush();
    expect(owns.result).toMatchObject({ gmlok: true, gmlvalue: false });
    expect(bought.result).toMatchObject({ gmlok: true, gmlvalue: true });
  });

  test("closing the checkout is a successful false", async () => {
    const { gml } = await started({ user: PLAYER, purchase: async () => false });
    const cb = callback();
    gml.gamavas_purchase(cb);
    await flush();
    expect(cb.result).toMatchObject({ gmlok: true, gmlvalue: false });
  });
});

describe("items", () => {
  test("the inventory comes back as an array of structs, and owns_item reads it", async () => {
    const { gml } = await started({ user: PLAYER });
    const list = callback();
    gml.gamavas_items(list);
    const sword = callback();
    gml.gamavas_owns_item("gold-sword", sword);
    const potion = callback();
    gml.gamavas_owns_item("potion", potion);
    await flush();
    expect(list.result.gmlvalue[1]).toMatchObject({ gmlkey: "potion", gmlquantity: 3 });
    expect(sword.result).toMatchObject({ gmlok: true, gmlvalue: false });
    expect(potion.result).toMatchObject({ gmlok: true, gmlvalue: true });
  });

  test("buy opens the checkout inside the click; consume returns what's left", async () => {
    const { gml, pass } = await started({ user: PLAYER });
    const bought = callback();
    gml.gamavas_buy("potion", 2, bought);
    expect(pass.calls.at(-1)).toEqual({
      method: "buy",
      args: ["potion", { quantity: 2 }],
      active: true,
    });
    await flush();
    expect(bought.result).toMatchObject({ gmlok: true, gmlvalue: true });
    const used = callback();
    gml.gamavas_consume("potion", 4, used);
    await flush();
    expect(used.result).toMatchObject({ gmlok: true, gmlvalue: 1 });
    const tooMany = callback();
    gml.gamavas_consume("potion", 5, tooMany);
    await flush();
    expect(tooMany.result).toMatchObject({ gmlok: false, gmlerror: "conflict" });
  });
});

describe("access token", () => {
  test("the token for your server, or signed_out", async () => {
    const { gml } = await started({ user: PLAYER });
    const cb = callback();
    gml.gamavas_access_token(cb);
    await flush();
    expect(cb.result).toEqual({ gmlok: true, gmlvalue: "token-1", gmlerror: "", gmlmessage: "" });
    gml.gamavas_sign_out(callback());
    await flush();
    gml.gamavas_access_token(cb);
    await flush();
    expect(cb.result).toMatchObject({ gmlok: false, gmlerror: "signed_out" });
  });
});

describe("callbacks", () => {
  test("a script index works through GMS_API.get_function", async () => {
    const { gml } = await started();
    const script = callback();
    gml.GMS_API = { get_function: (index: number) => (index === 7 ? script : undefined) };
    gml.gamavas_owns(7);
    await flush();
    expect(script.result).toMatchObject({ gmlok: true });
  });

  test("no callback, or one that throws, doesn't break anything", async () => {
    const { gml } = await started();
    gml.gamavas_owns(undefined);
    gml.gamavas_owns(-1);
    gml.gamavas_owns(() => {
      throw new Error("bug in the game");
    });
    await flush();
    const cb = callback();
    gml.gamavas_owns(cb);
    await flush();
    expect(cb.result.gmlok).toBe(true);
  });

  test("only the Gamavas client's own methods can be called", async () => {
    const { gml, pass } = await started();
    const cb = callback();
    gml.__gp.call("signInWithRedirect", [], cb);
    expect(cb.result).toMatchObject({ gmlok: false, gmlerror: "bad_request" });
    expect(pass.calls).toHaveLength(0);
  });
});

// ---------- The package's files ----------

const ext = readJson("extensions/GamavasPass/GamavasPass.yy");
const yyp = readJson("GamavasPass.yyp");
const metadata = readJson("metadata.json");
const declared = new Map(
  [...SOURCE.matchAll(/^function (gamavas_\w+)\(([^)]*)\)/gm)].map((m) => [
    m[1],
    m[2]
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean),
  ]),
);

describe("package files", () => {
  test("every GML function is in the extension, with the JS function's arguments", () => {
    const [file] = ext.files;
    expect(file.filename).toBe("gamavas_pass.js");
    expect(file.kind).toBe(5);
    expect(file.copyToTargets).toBe(32);
    const functions = file.functions as Any[];
    expect(new Set(functions.map((f) => f.name))).toEqual(new Set(declared.keys()));
    for (const f of functions) {
      const args = declared.get(f.name) ?? [];
      expect(f.externalName, f.name).toBe(f.name);
      expect(f.kind, f.name).toBe(5);
      expect(f.args, f.name).toHaveLength(args.length);
      expect(f.help, f.name).toBe(`${f.name}(${args.join(",")})`);
      for (const t of [...f.args, f.returnType]) expect([1, 2], f.name).toContain(t);
      expect(f.documentation, f.name).toStartWith("/// @desc ");
      for (const a of args) expect(f.documentation, f.name).toContain(`} ${a}`);
    }
  });

  test("the page gets the Gamavas script in its head", () => {
    expect(ext.html5Props).toBe(true);
    expect(ext.HTML5CodeInjection).toBe(
      '<GM_HTML5_PreStyle>\r\n<script src="https://gamavas.fun/sdk/pass.js"></script>\r\n</GM_HTML5_PreStyle>',
    );
  });

  test("the project lists the extension and its folder", () => {
    expect(yyp.resources).toEqual([
      { id: { name: ext.name, path: "extensions/GamavasPass/GamavasPass.yy" }, order: 0 },
    ]);
    for (const r of yyp.resources) expect(existsSync(join(PACKAGE_DIR, r.id.path))).toBe(true);
    expect(yyp.Folders.map((f: Any) => f.folderPath)).toContain(ext.parent.path);
    expect(packageFiles()).toEqual([
      "GamavasPass.yyp",
      "metadata.json",
      "extensions/GamavasPass/gamavas_pass.js",
      "extensions/GamavasPass/GamavasPass.yy",
    ]);
  });

  test("one version and package ID everywhere", () => {
    const changelog = readFileSync(
      fileURLToPath(new URL("../CHANGELOG.md", import.meta.url)),
      "utf8",
    );
    const version = metadata.version;
    expect(version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(yyp.MetaData.PackageVersion).toBe(version);
    expect(ext.extensionVersion).toBe(version);
    expect(changelog).toContain(`## ${version}`);
    expect(yyp.MetaData.PackageID).toBe(metadata.package_id);
    expect(metadata.package_id).toBe("fun.gamavas.pass");
  });

  test("the manifest lists every file with its MD5", () => {
    const xml = manifest();
    expect(xml.startsWith('\uFEFF<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
    const entries = [...xml.matchAll(/<file md5="([0-9A-F]{32})">([^<]+)<\/file>/g)];
    expect(entries.map((m) => m[2])).toEqual(packageFiles().map((f) => f.split("/").join("\\")));
    for (const [, md5, file] of entries) {
      const bytes = readFileSync(join(PACKAGE_DIR, (file ?? "").split("\\").join("/")));
      expect(md5).toBe(createHash("md5").update(bytes).digest("hex").toUpperCase());
    }
  });
});
