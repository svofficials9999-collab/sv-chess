# ROYAL CHESS - changelog and build rules

Live: https://svofficials9999-collab.github.io/sv-chess/

## 2.11.2 - starting a game always clears the result panel (cache sv-chess-v81)

- `newGame` closes the result panel and removes any celebration layer, so a new game can never open
  under the previous game's panel.

## 2.11.1 - the result panel is opaque on every ending (cache sv-chess-v80)

- Owner saw the end panel drawn behind the game's own buttons and hint line. Cause: `#gameover .gopanel`
  set size, radius and border but no background, so the sheet painted nothing and the controls showed
  through, and `#gameover`'s backdrop was almost clear at the top. The panel now paints the app's own
  panel gradient and the backdrop dims properly. Same sheet, same buttons, same wording.
- Checked at 360 px with the panel open on mate, stalemate, resignation, timeout and a game ended from a
  loaded position: the controls are covered on every one.
- Celebration: only one confetti layer exists at a time and a new game removes it, so particles can no
  longer fall over the next game or over an illegal-move message. Confetti still fires only from a real
  game end.

## 2.11.0 - a result is only chess.js's verdict on the board, and an illegal tap now says why (cache sv-chess-v79)

Owner reported the app calling checkmate in a position that was only check, and then asked why his king
could not take the knight next to it. Rules, look, layout and features are unchanged.

- **Where the verdict comes from.** The final result used to be read off one long-lived chess.js instance,
  and that same instance was rewritten on every screen refresh by the save routine (`pgn()` undoes and
  replays every move on the instance it runs on). A final result is now taken from a brand-new chess.js
  instance built from the FEN of the position on the screen, so a check cannot be announced as a
  checkmate. Checked in the app and against 4,000 generated check positions and 1,193 positions from 16
  played games: no disagreement with an independent rules engine.
- **Saving is read-only.** `rcSave` builds the PGN on a copy; the live game is never touched by a save.
  A finished game is no longer restored as a dead board on reopen.
- **No hand-written engine.** The negamax fallback is deleted; Stockfish is the only engine that plays for
  the computer, and a failed worker is restarted once instead of being replaced by hand-written moves.
  Levels stay Stockfish's own settings (skill level, UCI_Elo where it applies, movetime per level).
- **Illegal move explained, one line.** Tapping a square the selected piece cannot go to now says why, in
  Telugu or English, from chess.js's own answers: the piece is pinned, the king would be in check, that
  square or that piece is defended, another piece is in the way, not that piece's pattern, or castling is
  not possible now.
- Verified on the live build at 360 px: the reported FEN reports check with Kc2 as the only move, a true
  back-rank mate is mate, a stalemate is a draw, an illegal king capture shows the Telugu line, and a full
  game against the computer ended only on a real mate.

## 2.6.1 - the page reloads itself onto a new build (cache sv-chess-v64)

- When a new version takes over, the open page reloads once by itself instead of leaving the old
  cached build on screen. Guarded by a session flag, so it cannot loop.

## 2.6.0 - sounds, neon tap, capture blast, melody playlist, premium fonts, end panel (cache sv-chess-v63)

Owner's five instructions plus a sixth (fonts) and a seventh (end-of-game panel), same day.

- **Move sound, rebuilt.** A new recording-free clip synthesised for this app: a short bright contact
  click, damped wooden body resonances, a low board thump and a touch of felt diffusion. 0.30 s,
  4.4 KB. Every move plays it, with a tiny random pitch wobble so 40 moves never sound identical.
- **Capture sound, new and clearly different.** Sharp crack, seven splinters, the wooden body
  breaking, a low boom and a small metallic shimmer. 0.62 s, 8.2 KB. The old tone stack is kept only
  as a fallback if the clip cannot be decoded.
- **Capture blast on screen.** White impact flash, expanding gold shockwave disc, two rings, 26 spark
  streaks (gold plus a few cyan) and 7 spinning gold shards, plus a short board shake. Replaces the
  old 18-dot burst.
- **Neon tap highlight.** Tapping a piece now lights the square in neon cyan (pulsing frame plus an
  outer bloom), lights the piece itself (a screen-blended copy of the piece behind it, so the halo
  follows the piece's own outline), and draws the legal moves as glowing cyan dots and rings.
- **Music: melody tracks instead of the ambient bed.** A four-track playlist by Scott Buckley, all
  CC-BY 4.0, credited in Settings: Solace (the owner's own choice, kept), In This Moment, Home Was
  You, Wildflowers. One plays after another; "Next track" in Settings. Files are local, 96 kbps MP3.
- **Premium fonts, self-hosted.** Cinzel for English display, Manrope for English body, Noto Serif
  Telugu for Telugu display and Noto Sans Telugu for Telugu body, all Google Fonts (SIL OFL), stored
  in fonts/ so the app needs no third-party font request. Telugu conjuncts checked (సెట్టింగ్స్,
  స్వాగతం, స్టార్ట్ render cleanly, no dotted circles).
- **Board look: 3D depth.** Bevel-lit tiles, a slab frame with thickness, contact shadows under every
  piece. Settings > Board look switches between "3D depth" (default) and "Flat".
- **End-of-game panel.** A compact sheet at the bottom on checkmate, resignation, draw, time-out:
  who won, the reason, a big "Start a new game" button, Rematch and Home, and "View the final board"
  (or the X) to close it and study the position. The board stays visible above the panel; the
  in-game New button is unchanged. English and Telugu.
- Kept: six piece sets and the picker, full-width 2D board with coordinates inside, game logic,
  Telugu toggle, creator credit, layout, offline cache.
- Still missing: a true 3D (WebGL) board. The 2.5.2 attempt drew grey ovals and black blocks on the
  owner's phone and was withdrawn; 2.6.0 ships the CSS depth look instead of a view that cannot be
  verified on his device.

## 2.5.7 - dead settings rows removed (cache sv-chess-v62)

- Removed the "Lighting" and "Movement" rows from Themes & Settings. Neither changed anything on
  the 2D board, so they were dead controls.
- "3D environment" stays: it still changes the page background behind the board.
- No change to the board, the piece sets or the game itself.

## 2.5.6 - settings panel opens again, cache v61

- Fixed Themes & Settings failing to open: the panel built itself and then threw while wiring a
  handler to the Rendering dropdown that 2.5.4 had removed. It now opens normally.

## 2.5.5 - restore settings, piece sets and the in-game bar, cache v60

- Fixed a syntax error in enhancements.js introduced in 2.5.4 that stopped the whole file from
  running. On 2.5.4 the site had no Settings screen, no piece-set picker, no in-game
  Pause / Fullscreen / Settings bar and no save-and-resume. All of it works again.
- The board was never affected, because the board is drawn by the main page.

## 2.5.4 - 3D removed from the product, cache v59

- The board is forced to the flat 2D view on every device, whatever was saved before.
- The Rendering / 3D choice is deleted from Settings, not hidden. Until the 3D board can draw the
  pieces properly, there is nothing to choose.
- royal3d.js is no longer loaded at all and is out of the offline cache list.
- Six piece sets, the picker, the artwork, the Telugu labels, sound and layout are unchanged.

## 2.5.3 - 2D board is the default, cache v57

- Reverted the 2.5.2 3D changes: the 3D board drew two large black and grey rectangles on phones.
- The flat 2D board is now the default on every device, full width with the coordinates inside the
  playing area.

## 2.5.2 - 3D board attempt (withdrawn)

- Tried a 3D board view. It drew the pieces as flat grey ovals on phones and was withdrawn in
  2.5.3. Do not re-enable until the 3D piece rendering is fixed and tested on a phone.

## 2.5.1 - pieces no longer drawn twice, cache v54

- Fixed pieces being drawn twice on the same square, which doubled the shadows and made the board
  look muddy.
- Tapping a square now clears the previous piece image before drawing the new one.

## 2.5.0 - six selectable piece sets, rebuilt artwork (cache sv-chess-v53)

- All pieces rebuilt from scratch as new photorealistic 3D renders: polished metal with real
  reflections, ornate rounded bases, modelled crown, cross and horse mane. Drawn for this app,
  no stock or watermarked artwork used.
- Six piece sets, switchable in Settings > Piece set, saved on the device, gold by default:
  Royal Gold (gold v dark bronze), Crystal glass (clear v smoked), Marble (white v black),
  Wood (boxwood v walnut), Pearl (white v black pearl), Ivory & Ebony.
- Every set has its own two sides so the two colours can never be confused, and every one of the
  six pieces stays identifiable at 360-390 px: each piece carries a thin dark contour and a soft
  base shadow so it separates from both the ivory and the emerald squares.
- Pieces are now WebP (pieces/*.webp, pieces/<set>-*.webp) at the same 512 px framing, so the
  3D board, the 2D board, the captured trays, the promotion picker, the guide and the training
  board all pick up the chosen set with no layout change.
- The 2.4.0 pieces/*.png files are no longer referenced (kept in the repo only as history).
- Board, themes, sizes, rules, move dots, highlights, sound, music, controls, both player modes,
  Telugu mode, creator credit and the guide are unchanged.

## 2.4.0 - realistic Staunton piece set (cache sv-chess-v52)

- Every piece is now a real 3D render, lit once and stood upright on the board, instead of a
  sheared 3D solid. In the straight top-down view the upright images stay undistorted, so the
  pieces finally read as chess pieces and not as candles.
- Six unmistakable silhouettes: king with a cross, queen with a pointed crown, bishop with a
  tall mitre and slash, rook as a crenellated tower, knight as a horse head (muzzle, ears,
  serrated mane, eye), pawn as a ball on a short neck.
- Ivory is a solid cream body with a dark rim; ebony is solid dark. No glow, no transparency.
- Small, dark contact shadow tight under each base.
- Piece images regenerated in pieces/*.png (used by the 3D board, the 2D fallback, the guide,
  captured trays, the promotion picker and the training board).
- Board colours, themes, sizes, rules, move dots, highlights, sounds, controls, both player
  modes and Telugu mode are unchanged. Creator credit, guide and Telugu toggle kept.

## v1.4.0 (2026-10-23)
- REVIEW FIX (main rejected the v1.3.1 overhead look: converging sides + pieces as round
  tops): replaced the perspective camera with an OBLIQUE orthographic projection (top camera
  + shear matrix, camera-height-compensated). The board grid is now a mathematically perfect
  rectangle - opposite edges parallel, zero perspective convergence, gold rim flush to all
  four sides of the full-width square canvas - while every piece stands upright showing its
  full physical Staunton profile (king cross, queen coronet, bishop mitre, rook battlements,
  knight head). Straight frame AND recognizable pieces, both, no tradeoff.
- One-finger drag no longer tilts the board (user: not even slight slant); pinch zoom and
  double-tap zoom reset kept. Orientation flip now rotates the board/piece/highlight/fx
  groups (was camera theta), with orientation-aware tap mapping and world-space projection.
- Tap raycast uses exact rays for the sheared projection (manual unproject), verified:
  e2-e4 and e7-e5 land via real pointer events in both normal and flipped orientation;
  zero JS errors; 32 pieces, shadows on.
- v1.3.1 changes kept: wood-grain pieces (oak vs ebony) and maple/walnut board, calmer
  antique-gold rim, grounded shadows, 40-segment lathes.

## v1.3.1 (2026-10-23)
- User-driven redesign (voice 18:31 + annotated screenshot 18:34): board is now STRAIGHT
  (near-top-down camera, phi 0.78 -> 0.10; no more tilted slate/trapezoid look) and fills the
  total phone frame - square full-width canvas, camera fits the gold rim edge to edge, dark
  trapezoid corners gone.
- Ultra-realistic materials pass: procedural wood-grain (canvas texture + bump) on pieces
  (light oak vs ebony) and on the maple/walnut board; calmer antique-gold rim; grounded
  shadows (2048px) + soft fill light; smoother 40-segment piece lathes; knight head tilted
  back so the horse face reads from the straight top view.
- Colours changed per user permission. Orbit/pinch camera preserved (double-tap resets to
  the straight view). No rules, modes, effects, netplay or control changes.
- Verified headless at 390x844: 32 pieces render, r==need exact frame fit, real tap pipeline
  (pointer -> raycast) e2-e4 and e7-e5 both land, zero JS errors.

## v1.1.0 - 2026-10-23
- Rebranded to ROYAL CHESS per user master prompt: Royal Gold + Black Marble board themes,
  gold luxury palette, 5 AI levels (Beginner/Easy/Medium/Hard/Expert), Hint button.
  Fixed captured-tray phantom piece bug. Phase 2 (not in this build): true 3D pieces/camera,
  training mode, more themes, online multiplayer (no buttons shown until real).

## v1.0.0 - 2026-10-23
- First release. Two players on one phone, and vs computer with 8 levels
  (Beginner 1350 ELO to World Class 2850 ELO, Stockfish 10 via nmrugg stockfish.js, GPL).
- Clocks: none / 3 / 5 / 10 / 15+10s. Sounds, undo, resign, draw offers, promotion picker,
  move list, captured pieces, auto-flip option for 2-player.
- English first, Telugu toggle. Game guide in both languages. PWA installable, works offline.
- Created by D. Srinivas. Suggestion box mails svofficials9999@gmail.com.
- Piece artwork: Colin M. L. Burnett (CC BY-SA 3.0 / GFDL) via Wikimedia Commons.
- Rules library: chess.js (MIT). No ads, no sign-up, free forever.

## Rules for future edits (owner: D. Srinivas only)
1. Bump the cache name in sw.js and app-version meta on every change.
2. Re-test the live link at 360px and 414px before saying done.
3. Never remove the creator credit, guide, or Telugu toggle.
4. Free services only.

## v1.2.0 (2026-10-23)
- NEW: 3D board view (Three.js, vendored, free) - gold/obsidian 3D pieces, orbit + pinch camera, tap-to-move, glide/capture animations, check/last-move/legal-move highlights, auto shadow-off on slow phones. 2D stays the default and fallback (setup > Board view > 2D/3D).
- Fixed guide text: 5 levels up to Expert (was wrongly "8 levels ... World Class").
- Verified: engine levels genuinely differ (same position: Beginner a3 d10 / Medium Be2 d13 / Expert O-O-O d17). Draw rules automatic: 50-move, threefold, stalemate, insufficient material.

## v1.2.1 (2026-10-23)
- 3D view: wider default framing (whole board + frame visible), brighter obsidian pieces + stronger lighting for contrast, orbit tilt clamped so the board never leaves the view.
- Draw rules now follow FIDE claim/automatic split: 50-move and threefold repetition are CLAIMABLE (Draw button claims when available, still offers agreement otherwise); 75-move and fivefold are AUTOMATIC. Previously 50-move/threefold ended the game automatically (app-specific behavior) - fixed.

## v1.3.0 (2026-10-23)
- NEW (beta): Two Phones mode - play a friend on another phone with WebRTC phone-to-phone moves. No account, no game server: game codes are copied by the players themselves. Same Wi-Fi needs no helper; different networks can opt into the free Google STUN helper (off by default; Google sees only the phone IP for connecting). Some mobile networks can still block direct play. Moves/resign/draw offers sync both ways; draw claims follow the same rules as local play.

## v1.4.0 (2026-10-23)
- Capture blast effect: 💥 burst on the captured square (2D) + golden particle burst (3D), with a stronger capture sound (low thump + snap). Sound still fully controlled by the existing sound toggle.
- Win celebration: full-screen confetti rain above the game-over dialog (2D + 3D); existing win/lose jingles unchanged.
- 3D view straightened and enlarged per user request: camera now near-overhead (phi 0.15), canvas square again, board fills ~80-84% of the canvas (was ~74% in 4:3 tilted view). Drag still allows tilt 0.08-1.25 rad; double-tap resets to the overhead view.
- No rules, features, layout or netplay changes. Verified on 390x844: capture blast pixels present, confetti visible above modal, 3D blast particles live (fxCount=16), zero JS errors, 25-28fps on SwiftShader software rendering (real GPUs are faster).

## v1.5.0 (2026-10-23)
- Single realistic view per user request: the 2D/3D choice is removed from setup and the game screen. The app always shows the realistic 3D physical chess set; a simple 2D board remains only as a silent automatic fallback on devices without WebGL.
- Bigger board: 3D fit tightened so the board fills ~90% of the canvas (was ~80%), larger finger targets.
- Tap accuracy: tapping a piece's body now selects that piece (piece-first raycast), not whatever square the plane projection lands on.
- Capture blast, win confetti, rules, modes, netplay unchanged.

## v2.0.0 (2026-10-24)
- Larger pieces: physical geometry +20% width/depth, +14% height for standard styling. Straight orthographic board and exact raycast kept; normal/flipped legal pointer drags tested.
- Six actual 3D material palettes, three silhouette-preserving piece styles, environment colour palettes, lighting and glide-speed choices. Manual choice, no talent inference/locks. Backgrounds are graphic palettes, not modelled photographic rooms.
- Interactive starter training: piece movement, seven-half-move opening/castling exercise, knight fork, mate-in-one, legal move hints and explanations. A starter set, not a complete chess curriculum.
- Device-local PGN/FEN save/resume for local/CPU games. Restores paused; no network-match persistence/reconnect promise. Menu/background pauses local clocks; explicit Pause/Resume. Native fullscreen where browser permits.
- Independent effects/music volume and master mute; original generated ambient chord off by default. Lightweight2D choice and sustained-low-FPS automatic fallback. No physical budget-phone certification.
- King/queen selection rings, promotion burst, straight-view finish emphasis; no angled checkmate camera, preserving the user's later straight-board override.
- Service worker activation now retires only sv-chess-* caches, preserving sibling apps. No stored games removed.
- Optional original online platform (matchmaking/accounts/profiles/ratings/server reconnection) not implemented; existing manual-code WebRTC beta and cross-network caveat unchanged. No services/accounts/spending added.

## v2.1.0 (2026-10-24)
- Bounded foundation course: 18 interactive studies covering all six pieces, en passant and promotion, three opening lines, fork/pin/skewer, three mate-in-one patterns, and a free movement laboratory. Explanations in English/Telugu, device-local completion checks. A defined introductory course, not exhaustive chess education.
- Three original modelled lightweight 3D environments (columned hall, furnished room, arched arena) replace palette-only backgrounds. Static rendering avoids an extra continuous animation loop. Scene preview in settings; straight full-width board and exact tap geometry untouched.
- Original generated studio reflection texture for physical piece materials. Lighting settings now applied on first renderer initialization.
- Ambient audio starts at zero gain, removing an unintended loud initial transient; existing shared chord and opt-in volume unchanged.
- Menu fade transitions respect reduced motion; non-game navigation stops the board render loop. Top/game controls meet a 44px minimum. Storage failure cannot stop appearance application. Completed lesson hints no longer show undefined next moves.
- Existing CPU/local saves, themes, larger pieces, online beta and sibling storage/cache preservation retained. No new accounts, servers, analytics, paid dependencies or external assets.
- Optional advanced online platform remains outside this local release; physical-device performance/network coverage and listening audition are not certified by mobile browser emulation.

## v2.1.1 (2026-10-24)
- Upgrade integration test exposed an old worker finishing a background asset fetch after cache retirement and recreating its old cache. Global cache lookup could then serve stale HTML. Fetch lookup and offline fallback now read only the current named chess cache. Old/sibling caches cannot win request matching. Verified through a real old-worker-to-new-worker saved-game/offline upgrade.

## v2.2.0 (2026-10-24)
- Owner selected option3 from the real-track audition: Solace by Scott Buckley. Replaced the rejected synthesized ambient chord with the full selected recording, bundled locally as a96kbps MP3 (about4.1MB), no external streaming or tracking.
- Visible title/author/source/CCBY4 licence and compression-only change notice in English/Telugu music settings; source provenance retained in audio/SOURCES.txt. Free commercial software use with credit verified from the composer's own pages. No paid licences/accounts created.
- Separate music play/stop, gentle starting volume0.12, adjustable volume, master mute and background pause. Off for new users until chosen; browser autoplay restrictions respected. Full track repeats only while enabled. Existing effects volume unchanged.
- Real audio decoding/time advancement/play-stop/mute verified, not a claim of listening audition. All prior local-phase release caveats remain.

## v2.2.1 (2026-10-24)
- Nonbackend integrity audit: serialize engine/hint searches so one response cannot replace another callback. Bound unresponsive worker recovery and ignore callbacks for a different game/FEN/promotion context. Correct fallback negamax mate score.
- Disable unsynchronised Undo and assisted Hint during two-phone matches; both remain available locally. Verify incoming peer move ownership, square/promotion shape, legal result and draw claims; reject unsolicited draw acceptance. These protect normal peer consistency, not server-authoritative anti-cheat or reconnection.
- Captured trays now use actual capture history, fixing false captured pawns after promotion. Timeout against a bare king is a draw. Stale draw/resign modal callbacks cannot finish a replacement game.
- Correct Telugu pawn/en-passant/guide mistranslations and describe castling/draw claim rules precisely. Larger pieces/straight board/themes/training/local saves/Solace unchanged. Hosted Cloudflare phase explicitly deferred by owner, not deployed or completed.

##2.2.2 -25October2026
- User-requested visual correction: thinking status is a19px-high edge pill, with no full-board dimming, large panel, pulse or glow. Piece sizes and engine behaviour unchanged.
- Home hero uses original realistic golden horse artwork instead of flat knight icon. Install icon unchanged.
- Cachev43 includes home artwork. Saved-game/settings keys and music untouched.

##2.2.3 -25October2026 realistic Royal Chess icon
- Replaced flat knight branding with original realistic golden horse sculpture across favicon,Apple touchicon,PNG192/512install icons,maskable512andmatchinghomehero.Legacyicon.svgembedsthesamePNG.
- Androidmaskablehasextrasafemargin.Installedlaunchericonrefreshiscontrolledbybrowser/OS;newmanifestassetsdonotproveanexistingphoneiconhaschanged.
- Boardpiececode/assets,SVPRIMEcreatorlogo,engine,settingsandsavesunchanged.CPUHardlegalreply,savedreload/resume,tinythinkingstatus320/393/430regressionpassed. Cachev44,app2.2.3.

##2.2.4 -25October2026homeheadings
- User-requestedfuturistichomecardheadings:staticbrightcyan,subtlesoftglow,goldaccentbar;Teluguletterspacingremainsnormal.Noboard/gameplay/wording/layout/settings/savechange.Realisticgoldhorsepreserved.Cachev45.

##2.2.5 -25October2026futuristiclaunchericon
- Userclarifiedactualphonelauncherandpremiumfuturisticdirection. Neworiginalrealisticgoldknightwithrestrainedcyanorbit,install/Apple/favicon/maskableassetsnewfilenames,matchinghero. Preserves2.2.4cyan/goldheadings. Cachev46.
- Screenshotconfirmedphoneoldwhiteknightpersistedafterpublic2.2.3assets;browser/OSrefreshnotcontrolledbywebpage. Nouninstall/localdataclear.

## 2.2.6 - 25 October 2026 board colour refinement
- Owner marked the board and requested a different colour. Royal Gold and Crystal board squares now use emerald green + ivory, retaining their existing distinct piece materials and frame, all other themes and gameplay.
- Same palette in lightweight 2D. Crystal's old blue/grey squares no longer remain in its 3D view. Existing theme IDs, settings and saved games are unchanged; no forced theme reset.
- Cache v47. Verified 32 pieces in each 3D palette, Telugu/English mobile screens, 320/393/430 layouts, 2D fallback and CPU legal reply/save/reload/resume.

## 2.2.7 - 29 December 2026 spoken checkmate
- Owner asked for the app to say "Checkmate" out loud when the game ends in mate (he had just lost to the computer): the word is spoken at the moment mate is reached, for both endings - the player winning and the computer winning, in two-player and two-phone games too.
- Uses the phone's own speech engine (Web Speech API), so nothing is downloaded and no service or account is involved. The first tap on the app primes speech the same way it already primes the effect sounds, so Chrome on Android does not block it as autoplay. The existing sound toggle and effects volume still silence it; draws, resignations and time-outs stay silent as before.
- No layout, button, wording, board, piece, engine, netplay, saved-game or theme change. Existing move, capture, check, castle, promotion, win and lose sounds untouched.
- Cache v48, app 2.2.7. Verified in Chrome: real fool's mate in two-player mode speaks once, computer-wins mate speaks, Telugu mode speaks, draw and muted play stay silent, zero JS errors, effect sounds still firing.

## 2.2.8 - 29 December 2026 recorded checkmate voice
- The owner's recorded single word "Checkmate" (English male voice, 0.77 s, 6.7 KB MP3, bundled locally, no service or account) now plays at the moment of mate instead of relying on the phone's speech engine. Same voice on every phone.
- Trimmed leading silence so the word starts at once, gentle fade at the end, no delay added. Played through the same tap-unlocked audio path as the effect sounds; the phone's own speech engine speaks the word only if the audio file cannot play. The sound toggle and effects volume still control it; draws, resignations and time-outs stay silent.
- No layout, button, wording, board, engine, netplay, saved-game or theme change. Cache v49, app 2.2.8. The new clip is in the offline cache list.

## 2.2.9 - 29 December 2026 wooden move sound
- Owner: "coine moveing kuda better undali" - the piece-move sound should be better. The old move sound was a thin 440 Hz square-wave click. It is now a soft wooden knock: a short impact, a little body from the piece and the board, and a short tail. 0.19 s, mono, 2.3 KB MP3, bundled in the offline cache so it is the same on every phone. Generated for the app, no third-party recording and no licence needed (audio/SOURCES.txt).
- Only the move sound changed. The capture sound keeps its own low thump and snap and stays clearly different; check, castle, promotion, win, lose, tick, button and the recorded checkmate voice are untouched. The sound toggle, master mute and effects volume still control the new sound, and the old click remains only as a fallback if the clip cannot be decoded.
- Each move varies the clip by a few per cent in pitch and level so 40 moves in a row do not sound machine-identical.
- No layout, button, wording, board, piece, engine, netplay, saved-game or theme change. Cache v50, app 2.2.9.

## 2.3.0 - 29 December 2026 realistic piece set
- Owner: "Elaphnat King Minister Horses Camel Soldiers - Coins realistic ga undali sariga recognize kavadam ledhu..... Srt fix realistic coins". The pieces now have real Staunton silhouettes instead of the old abstract shapes: king with a cross, queen (minister) with a coronet of points and an orb, bishop with a mitre, its slash and a ball, rook as a crenellated castle tower, knight as a horse head with ears, mane and muzzle, pawn as a soldier with a round head. Each is a turned profile with its own real height, so the king is the tallest and the pawn the shortest, and the knight is the only piece with a head.
- The straight board is unchanged (still an orthographic top view, no converging sides) but the pieces now stand at their true height and the view is pulled back a little, so the back rank's heads are no longer cut off by the frame. Board size, colours and themes are as before; the board is a little narrower on screen because the upright pieces need that head-room.
- Ivory and dark ebony pieces, one light direction for the whole set, soft contact shadows, a clear-coat finish.
- 12 rendered piece images (ivory and dark, transparent background, soft contact shadow) in pieces/*.png for the 2D fallback board, the game guide, the captured-piece trays, the promotion picker and the training board. The old flat SVG pieces stay in the file as an automatic fallback if an image cannot load.
- Nothing else changed: board colours, themes, sizes, rules, move dots, highlights, the wooden move knock, capture sound, recorded checkmate voice, sound and mute controls, undo/hint/draw/resign, two-player, vs computer, two-phone beta, Telugu, offline cache.
- Cache v51, app 2.3.0. Verified in Chrome at 320/375/390/430: 32 pieces in every width, no JS errors, guide and promotion picker show the new images, moves and captures play.
