# Gamavas Passport for GameMaker

Sign in with Gamavas for GameMaker games: player accounts, achievements and XP that carry across games, and selling your game.

This extension is for the **HTML5** export, including games on Gamavas, itch.io and your own site. Windows, macOS, Linux, mobile and GX.games exports aren't supported yet. Guard your calls with `os_browser != browser_not_a_browser` if your game also builds for those.

It works with GameMaker LTS 2022 and later.

## Install

Download `GamavasPass-<version>.yymps` from [Releases](https://github.com/Gamavas/pass-gamemaker/releases). In GameMaker, choose **Tools → Import Local Package**, pick the file and import **GamavasPass**. The extension adds the Gamavas script to your game's page by itself.

## 1. Connect your game

At [creators.gamavas.fun](https://creators.gamavas.fun), connect your game listing. You get a client ID. It's public, so it's fine to put in your game.

Under **Where sign-in returns**, add the exact page your game runs on, e.g. `https://your-game.example/`. To test from GameMaker, also add the local address the HTML5 runner opens, e.g. `http://127.0.0.1:51264/`. Use your port, and nothing after `?` or `#`.

## 2. Sign players in

Start Gamavas Passport once, for example in your first room's Create event:

```gml
gamavas_init("YOUR_CLIENT_ID");
gamavas_on_player_changed(function(_player) {
    show_debug_message(is_undefined(_player) ? "Signed out" : "Hi @" + _player.handle);
});
```

Then sign the player in from a click or tap, because browsers only open popups then. For example, in a button's Left Pressed event:

```gml
gamavas_sign_in(false, function(_r) {
    if (_r.ok) show_debug_message("Hi @" + _r.value.handle);
    else show_debug_message(_r.error + ": " + _r.message);   // "popup_closed", "access_denied"…
});
```

Every function that talks to Gamavas calls your callback with a struct:

```gml
{ ok: true,  value: <the answer>, error: "",     message: "" }
{ ok: false, value: undefined,    error: "code", message: "what happened" }
```

The player's sign-in is remembered between visits. Once `gamavas_is_ready()` is true, `gamavas_is_signed_in()` and `gamavas_player()` say who's signed in. `gamavas_on_player_changed` also tells you about a remembered player.

The player:

```gml
{ id: "…", handle: "ace", displayName: "Ace", avatarUrl: "https://…", email: "" }
```

`id` is the player's Gamavas ID, the same in every game. `email` is only set if you asked for it (`gamavas_sign_in(true, …)`) and the player agreed to share it. Missing values are `""`, never undefined.

If the popup is blocked, the page goes to Gamavas and back instead, and the player is signed in when the game loads again.

To sign the player out of your game (not of Gamavas): `gamavas_sign_out(callback)`.

## 3. Achievements and XP

Add achievements to your app in Gamavas Creators, then:

```gml
gamavas_unlock("first-win", true, function(_r) {     // true: show the "Achievement unlocked" notice
    if (_r.ok && _r.value.newlyUnlocked) show_debug_message("+" + string(_r.value.xpAwarded) + " XP");
});

gamavas_achievements(function(_r) {
    if (!_r.ok) exit;
    for (var i = 0; i < array_length(_r.value); i++) {
        var _a = _r.value[i];   // { key, name, description, iconUrl, xp, unlocked, unlockedAt }
    }
});

gamavas_progress(function(_r) {
    if (_r.ok) show_debug_message("Level " + string(_r.value.level));   // { xp, level, title, toNextLevel }
});
```

Unlocking again is harmless. Achievements marked **server** in the portal can only be unlocked from your server, with your secret key.

## 4. Paid games

Set a price on your app's **Store** page in Gamavas Creators, then:

```gml
gamavas_owns(function(_r) {
    if (_r.ok && _r.value) room_goto(rm_game);
});

// From the Buy button's click:
gamavas_purchase(function(_r) {
    if (_r.ok && _r.value) room_goto(rm_game);    // false: closed without buying
});
```

Players pay with Gams, and you get 90% of the price.

## 5. Items

Sell items inside your game for Gams: skins, upgrades, potions. Define them on your app's **Items** page in [Gamavas Creators](https://creators.gamavas.fun). Gamavas shows the price and asks the player to confirm, so your game never takes Gams itself. You keep 90%.

```gml
gamavas_owns_item("gold-sword", function(result) {
    if (result.ok && !result.value) show_buy_button = true;
});

// In a click or tap event: Gamavas's checkout is a popup.
gamavas_buy("gold-sword", 1, function(result) {
    if (result.ok && result.value) equip("gold-sword");
});

gamavas_consume("potion", 1, function(result) {
    if (result.ok) potions = result.value; // how many are left
});

gamavas_items(function(result) { inventory = result.value; });
```

**Permanent** items are owned once; **consumable** ones stack (up to 99 per purchase) and your game uses them up. In test mode, items are free for you and your testers, in a separate test inventory. See [Selling items](https://docs.gamavas.fun/pass/items).

## Options

```gml
gamavas_init_ext("YOUR_CLIENT_ID", {
    test: false,        // test mode: free test purchases for you and your testers; off before you ship
    analytics: true,    // play time for your app's Analytics page; never earns XP
    issuer: "https://staging.gamavas.fun/api/auth",   // only for testing against staging
});
```

## Errors

`error` is one of:

- `popup_closed` or `access_denied` when signing in
- `popup_blocked`
- `signed_out` (sign the player in first)
- `forbidden`, `not_found` or `rate_limited`
- `network`
- `not_initialized` (call `gamavas_init` first)

## Your server

If your game has a server, get the player's access token with `gamavas_access_token(function(_r) { if (_r.ok) send_to_server(_r.value); })`. Send it to your own server, which asks Gamavas who it belongs to with `@gamavas/pass-server`'s `verifyPlayer`. Never trust a player ID your game sends.

## License

MIT. See [LICENSE.md](LICENSE.md).

## Developing this extension

The source lives in the Gamavas monorepo under `sdks/gamemaker`; this repository only gets releases.

- `package/` is the local package: the project file, `metadata.json` and the extension (`GamavasPass.yy` and `gamavas_pass.js`). It uses the same layout as YoYo Games' own extension packages.
- `bun sdks/gamemaker/scripts/pack.ts` writes `yymanifest.xml` and builds `dist/GamavasPass-<version>.yymps`.
- `bun test sdks/gamemaker` runs the JavaScript in a fake page, then checks that the extension's function list matches it and that the manifest's checksums are right.
