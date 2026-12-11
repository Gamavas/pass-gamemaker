// Gamavas Passport for GameMaker (HTML5 export). The Gamavas script (gamavas.fun/sdk/pass.js, added to
// the page's <head> by the extension) does the work; these functions are what GML calls.
//
// Results reach GML through callbacks, as a struct: { ok, value, error, message }. GML structs in the
// HTML5 runner are objects whose keys start with "gml", and GML functions are called as
// fn(self, other, ...args), as in YoYo Games' own HTML5 extensions.

const __gamavas_pass = {
  DEFAULT_ISSUER: "https://gamavas.fun/api/auth",
  METHODS: [
    "signIn",
    "signOut",
    "unlock",
    "achievements",
    "progress",
    "owns",
    "purchase",
    "getAccessToken",
    "items",
    "buy",
    "consume",
  ],
  NEEDS_GESTURE: ["signIn", "purchase", "buy"],
  pass: null,
  initialized: false,
  started: false,
  ready: false,
  player: null,
  waiting: [],
  listeners: [],

  /** JS value → GML value: "gml" keys, and no nulls (a missing struct field is an error in GML). */
  toGml(value) {
    if (value === null || value === undefined) return "";
    if (Array.isArray(value)) return value.map((item) => __gamavas_pass.toGml(item));
    if (typeof value === "object") {
      const struct = {};
      for (const [key, item] of Object.entries(value))
        struct[`gml${key}`] = __gamavas_pass.toGml(item);
      return struct;
    }
    return value;
  },

  /** A GML struct's field, by its GML name. */
  field(struct, name) {
    if (!struct || typeof struct !== "object") return undefined;
    return struct[`gml${name}`] ?? struct[name];
  },

  /** Calls a GML function or method (or a script, by index) with these arguments. */
  callGml(callback, ...args) {
    let fn = callback;
    if (typeof fn !== "function" && typeof GMS_API !== "undefined" && GMS_API.get_function)
      fn = GMS_API.get_function(callback);
    if (typeof fn !== "function") return;
    try {
      fn(null, null, ...args);
    } catch (e) {
      console.error("[Gamavas Passport] Error in your callback:", e);
    }
  },

  result(ok, value, error, message) {
    return { gmlok: ok, gmlvalue: value, gmlerror: error, gmlmessage: message };
  },

  playerStruct(player) {
    return player
      ? __gamavas_pass.toGml({
          id: player.id,
          handle: player.handle,
          displayName: player.displayName,
          avatarUrl: player.avatarUrl,
          email: player.email,
        })
      : undefined;
  },

  setPlayer(player) {
    const before = __gamavas_pass.player;
    __gamavas_pass.player = player ?? null;
    if ((before?.id ?? null) === (player?.id ?? null)) return;
    for (const listener of __gamavas_pass.listeners)
      __gamavas_pass.callGml(listener, __gamavas_pass.playerStruct(player));
  },

  // Browsers only open popups from a click. GameMaker reacts to the click on its next frame, still
  // within the click's "transient activation" in current browsers, so go now when it's active;
  // otherwise on the player's next click or key.
  onGesture(fn) {
    const activation = globalThis.navigator?.userActivation;
    if (!activation || activation.isActive) return fn();
    const events = ["pointerup", "touchend", "keyup"];
    const once = () => {
      for (const type of events) document.removeEventListener(type, once, true);
      fn();
    };
    for (const type of events) document.addEventListener(type, once, true);
  },

  /** The page normally has the script from the <head>. If not, wait a moment, then load it. */
  async loadSdk(issuer) {
    for (let waited = 0; !globalThis.GamavasPass && waited < 2000; waited += 50)
      await new Promise((resolve) => setTimeout(resolve, 50));
    if (globalThis.GamavasPass) return globalThis.GamavasPass;
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${issuer.replace(/\/api\/auth\/?$/, "")}/sdk/pass.js`;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
    if (!globalThis.GamavasPass) throw new Error("no GamavasPass");
    return globalThis.GamavasPass;
  },

  async start(options) {
    const self = __gamavas_pass;
    try {
      const sdk = await self.loadSdk(options.issuer);
      const pass = sdk.create(options);
      pass.onChange((player) => self.setPlayer(player));
      // Back from a full-page sign-in (used when the popup was blocked): finish it first.
      await pass.ready;
      self.pass = pass;
      // A remembered player counts as a change too, once.
      self.setPlayer(pass.user ?? null);
    } catch (e) {
      console.warn("[Gamavas Passport] Couldn't load the Gamavas script.", e);
    }
    self.started = true;
    self.ready = true;
    const waiting = self.waiting;
    self.waiting = [];
    for (const run of waiting) run();
  },

  /** Calls the Gamavas client, then the GML callback with the result, its value shaped by `shape`. */
  call(method, args, callback, shape = (value) => __gamavas_pass.toGml(value)) {
    const self = __gamavas_pass;
    const reply = (ok, value, error, message) =>
      self.callGml(callback, self.result(ok, value, error, message));
    const fail = (e) => reply(false, undefined, e?.code || "error", e?.message || String(e));
    const run = () => {
      const pass = self.pass;
      if (!pass)
        return fail({
          code: self.started ? "network" : "not_initialized",
          message: self.started ? "Couldn't load the Gamavas script." : "Call gamavas_init first.",
        });
      if (!self.METHODS.includes(method)) return fail({ code: "bad_request", message: method });
      const go = () => {
        let promise;
        try {
          promise = Promise.resolve(pass[method](...args));
        } catch (e) {
          return fail(e);
        }
        promise.then((value) => {
          // A call whose answer can be empty (the access token when signed out) fails instead.
          if (value === null && method === "getAccessToken")
            return fail({ code: "signed_out", message: "Sign the player in first." });
          reply(true, shape(value), "", "");
        }, fail);
      };
      if (self.NEEDS_GESTURE.includes(method)) self.onGesture(go);
      else go();
    };
    if (self.started) run();
    else if (self.initialized) self.waiting.push(run);
    else run();
  },
};

// ---------- Functions for GML ----------

function gamavas_init(client_id) {
  gamavas_init_ext(client_id, undefined);
}

function gamavas_init_ext(client_id, options) {
  const self = __gamavas_pass;
  if (self.initialized) return;
  const clientId = String(client_id ?? "").trim();
  if (!clientId) {
    console.warn("[Gamavas Passport] gamavas_init needs your client ID.");
    return;
  }
  self.initialized = true;
  const issuer = String(self.field(options, "issuer") || self.DEFAULT_ISSUER).replace(/\/+$/, "");
  const analytics = self.field(options, "analytics");
  void self.start({
    clientId,
    issuer,
    analytics: analytics === undefined ? true : Boolean(analytics),
    test: Boolean(self.field(options, "test")),
  });
}

function gamavas_is_ready() {
  return __gamavas_pass.ready;
}

function gamavas_is_signed_in() {
  return __gamavas_pass.player !== null;
}

function gamavas_player() {
  return __gamavas_pass.playerStruct(__gamavas_pass.player);
}

function gamavas_on_player_changed(callback) {
  __gamavas_pass.listeners.push(callback);
}

function gamavas_sign_in(ask_for_email, callback) {
  __gamavas_pass.call("signIn", [{ email: Boolean(ask_for_email) }], callback, (player) =>
    __gamavas_pass.playerStruct(player),
  );
}

function gamavas_sign_out(callback) {
  __gamavas_pass.call("signOut", [], callback, () => true);
}

function gamavas_unlock(key, show_notice, callback) {
  __gamavas_pass.call("unlock", [String(key), { notify: Boolean(show_notice) }], callback);
}

function gamavas_achievements(callback) {
  __gamavas_pass.call("achievements", [], callback);
}

function gamavas_progress(callback) {
  __gamavas_pass.call("progress", [], callback);
}

function gamavas_owns(callback) {
  __gamavas_pass.call("owns", [], callback, (owned) => Boolean(owned));
}

function gamavas_purchase(callback) {
  __gamavas_pass.call("purchase", [], callback, (bought) => Boolean(bought));
}

function gamavas_items(callback) {
  __gamavas_pass.call("items", [], callback);
}

function gamavas_owns_item(key, callback) {
  __gamavas_pass.call("items", [], callback, (items) =>
    Array.isArray(items) ? items.some((i) => i.key === String(key) && i.quantity > 0) : false,
  );
}

function gamavas_buy(key, quantity, callback) {
  const count = Math.max(1, Math.floor(Number(quantity) || 1));
  __gamavas_pass.call("buy", [String(key), { quantity: count }], callback, (bought) =>
    Boolean(bought),
  );
}

function gamavas_consume(key, quantity, callback) {
  const count = Math.max(1, Math.floor(Number(quantity) || 1));
  __gamavas_pass.call("consume", [String(key), count], callback, (left) => Number(left) || 0);
}

function gamavas_access_token(callback) {
  __gamavas_pass.call("getAccessToken", [], callback, (token) => String(token));
}
