# Changelog

## 0.3.0 (2026-12-06)

- Items sold for Gams: `gamavas_items(callback)`, `gamavas_owns_item(key, callback)`, `gamavas_buy(key, quantity, callback)` (Gamavas's checkout, from a click or tap) and `gamavas_consume(key, quantity, callback)`. Define items on your app's **Items** page in Gamavas Creators.
- Games are now bought with Gams.

## 0.2.0 (2026-12-01)

- `gamavas_access_token(callback)`: the player's access token for your own server to verify with `@gamavas/pass-server` (`signed_out` when no one is signed in).

## 0.1.0 (2026-12-01)

First release, for GameMaker's HTML5 export.

- Sign in with Gamavas in a popup: `gamavas_sign_in`, `gamavas_sign_out`, `gamavas_player`, `gamavas_is_signed_in`, `gamavas_on_player_changed`.
- Achievements and XP: `gamavas_unlock` (with the "Achievement unlocked" notice), `gamavas_achievements`, `gamavas_progress`.
- Paid games: `gamavas_owns` and `gamavas_purchase` (card or purchased coins), with test mode.
- Results come to your callback as a struct: `{ ok, value, error, message }`.
- Play time for your app's analytics (turn off with `{ analytics: false }`).
