{
  "%Name": "GamavasPass",
  "androidactivityinject": "",
  "androidclassname": "",
  "androidcodeinjection": "",
  "androidinject": "",
  "androidmanifestinject": "",
  "androidPermissions": [],
  "androidProps": false,
  "androidsourcedir": "",
  "author": "Gamavas",
  "classname": "",
  "copyToTargets": 32,
  "description": "Sign in with Gamavas: player accounts, achievements and XP, and selling your game and items. HTML5 export.",
  "exportToGame": true,
  "extensionVersion": "0.3.0",
  "files": [
    {
      "%Name": "",
      "constants": [],
      "copyToTargets": 32,
      "filename": "gamavas_pass.js",
      "final": "",
      "functions": [
        {
          "%Name": "gamavas_init",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Starts Gamavas Passport with your app's client ID from creators.gamavas.fun. Call once, e.g. in your first room's Create event. HTML5 export only.\r\n/// @param {string} client_id",
          "externalName": "gamavas_init",
          "help": "gamavas_init(client_id)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_init",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_init_ext",
          "argCount": 0,
          "args": [
            1,
            1
          ],
          "documentation": "/// @desc As gamavas_init, with a struct of options: { test, analytics, issuer }.\r\n/// @param {string} client_id\r\n/// @param {struct} options",
          "externalName": "gamavas_init_ext",
          "help": "gamavas_init_ext(client_id,options)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_init_ext",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_is_ready",
          "argCount": 0,
          "args": [],
          "documentation": "/// @desc True once Gamavas Passport knows who's signed in (including after a full-page sign-in).\r\n/// @returns {bool}",
          "externalName": "gamavas_is_ready",
          "help": "gamavas_is_ready()",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_is_ready",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_is_signed_in",
          "argCount": 0,
          "args": [],
          "documentation": "/// @desc True when a player is signed in. Players stay signed in between visits.\r\n/// @returns {bool}",
          "externalName": "gamavas_is_signed_in",
          "help": "gamavas_is_signed_in()",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_is_signed_in",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_player",
          "argCount": 0,
          "args": [],
          "documentation": "/// @desc The signed-in player { id, handle, displayName, avatarUrl, email }, or undefined.\r\n/// @returns {struct}",
          "externalName": "gamavas_player",
          "help": "gamavas_player()",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_player",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 1
        },
        {
          "%Name": "gamavas_on_player_changed",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Calls callback(player) whenever the player signs in or out. player is undefined when signed out.\r\n/// @param {function} callback",
          "externalName": "gamavas_on_player_changed",
          "help": "gamavas_on_player_changed(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_on_player_changed",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_sign_in",
          "argCount": 0,
          "args": [
            2,
            1
          ],
          "documentation": "/// @desc Opens the Gamavas sign-in popup. Call from a click or tap. callback(result): result.value is the player.\r\n/// @param {bool} ask_for_email\r\n/// @param {function} callback",
          "externalName": "gamavas_sign_in",
          "help": "gamavas_sign_in(ask_for_email,callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_sign_in",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_sign_out",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Signs the player out of this game (not of Gamavas). callback(result).\r\n/// @param {function} callback",
          "externalName": "gamavas_sign_out",
          "help": "gamavas_sign_out(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_sign_out",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_unlock",
          "argCount": 0,
          "args": [
            1,
            2,
            1
          ],
          "documentation": "/// @desc Unlocks an achievement. callback(result): result.value is { newlyUnlocked, xpAwarded, achievement }.\r\n/// @param {string} key\r\n/// @param {bool} show_notice\r\n/// @param {function} callback",
          "externalName": "gamavas_unlock",
          "help": "gamavas_unlock(key,show_notice,callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_unlock",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_achievements",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Gets this game's achievements. callback(result): result.value is an array of { key, name, description, iconUrl, xp, unlocked, unlockedAt }.\r\n/// @param {function} callback",
          "externalName": "gamavas_achievements",
          "help": "gamavas_achievements(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_achievements",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_progress",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Gets the player's Gamavas level. callback(result): result.value is { xp, level, title, toNextLevel }.\r\n/// @param {function} callback",
          "externalName": "gamavas_progress",
          "help": "gamavas_progress(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_progress",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_owns",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Checks whether the player owns your game. callback(result): result.value is true or false.\r\n/// @param {function} callback",
          "externalName": "gamavas_owns",
          "help": "gamavas_owns(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_owns",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_purchase",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Opens Gamavas's checkout. Call from a click or tap. callback(result): result.value is true once owned, false if closed.\r\n/// @param {function} callback",
          "externalName": "gamavas_purchase",
          "help": "gamavas_purchase(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_purchase",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_items",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc Gets your game's items with what the player holds. callback(result): result.value is an array of { key, name, description, iconUrl, priceGams, kind, onSale, quantity, owned }.\r\n/// @param {function} callback",
          "externalName": "gamavas_items",
          "help": "gamavas_items(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_items",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_owns_item",
          "argCount": 0,
          "args": [
            1,
            1
          ],
          "documentation": "/// @desc Checks whether the player holds an item. callback(result): result.value is true or false.\r\n/// @param {string} key\r\n/// @param {function} callback",
          "externalName": "gamavas_owns_item",
          "help": "gamavas_owns_item(key,callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_owns_item",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_buy",
          "argCount": 0,
          "args": [
            1,
            2,
            1
          ],
          "documentation": "/// @desc Opens Gamavas's checkout for an item (Gamavas shows the price in Gams and asks the player to confirm). Call from a click or tap. callback(result): result.value is true once they have it, false if closed.\r\n/// @param {string} key\r\n/// @param {real} quantity\r\n/// @param {function} callback",
          "externalName": "gamavas_buy",
          "help": "gamavas_buy(key,quantity,callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_buy",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_consume",
          "argCount": 0,
          "args": [
            1,
            2,
            1
          ],
          "documentation": "/// @desc Uses up some of a consumable the player holds. callback(result): result.value is how many are left. Fails with conflict if they don't have that many.\r\n/// @param {string} key\r\n/// @param {real} quantity\r\n/// @param {function} callback",
          "externalName": "gamavas_consume",
          "help": "gamavas_consume(key,quantity,callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_consume",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        },
        {
          "%Name": "gamavas_access_token",
          "argCount": 0,
          "args": [
            1
          ],
          "documentation": "/// @desc The player's access token, refreshed when needed. callback(result): result.value is the token; send it to your own server, which asks Gamavas who it belongs to (@gamavas/pass-server). Fails with signed_out.\r\n/// @param {function} callback",
          "externalName": "gamavas_access_token",
          "help": "gamavas_access_token(callback)",
          "hidden": false,
          "kind": 5,
          "name": "gamavas_access_token",
          "resourceType": "GMExtensionFunction",
          "resourceVersion": "1.0",
          "returnType": 2
        }
      ],
      "init": "",
      "kind": 5,
      "name": "",
      "order": [],
      "origname": "",
      "ProxyFiles": [],
      "resourceType": "GMExtensionFile",
      "resourceVersion": "1.0",
      "uncompress": false,
      "usesRunnerInterface": false
    }
  ],
  "gradleinject": "",
  "hasConvertedCodeInjection": true,
  "helpfile": "",
  "HTML5CodeInjection": "<GM_HTML5_PreStyle>\r\n<script src=\"https://gamavas.fun/sdk/pass.js\"></script>\r\n</GM_HTML5_PreStyle>",
  "html5Props": true,
  "IncludedResources": [],
  "installdir": "",
  "iosCocoaPodDependencies": "",
  "iosCocoaPods": "",
  "ioscodeinjection": "",
  "iosdelegatename": "",
  "iosplistinject": "",
  "iosProps": false,
  "iosSystemFrameworkEntries": [],
  "iosThirdPartyFrameworkEntries": [],
  "license": "MIT",
  "maccompilerflags": "",
  "maclinkerflags": "",
  "macsourcedir": "",
  "name": "GamavasPass",
  "options": [],
  "optionsFile": "options.json",
  "packageId": "",
  "parent": {
    "name": "Gamavas Pass",
    "path": "folders/Gamavas Pass.yy"
  },
  "productId": "",
  "resourceType": "GMExtension",
  "resourceVersion": "1.2",
  "sourcedir": "",
  "supportedTargets": -1,
  "tvosclassname": null,
  "tvosCocoaPodDependencies": "",
  "tvosCocoaPods": "",
  "tvoscodeinjection": "",
  "tvosdelegatename": null,
  "tvosmaccompilerflags": "",
  "tvosmaclinkerflags": "",
  "tvosplistinject": "",
  "tvosProps": false,
  "tvosSystemFrameworkEntries": [],
  "tvosThirdPartyFrameworkEntries": []
}
