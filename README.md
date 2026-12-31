# Foothold • Western Front 1.5.3

**Want to contribute?** [Set up a local game and open your first pull request](CONTRIBUTING.md).

[Play Foothold online](https://foothold-val-de-saire.jaredjlg2.workers.dev/) in desktop Chrome or Edge with WebGL 2, graphics acceleration, a keyboard and a mouse or trackpad. The standalone **Foothold.html** also plays solo offline.

Uncheck **Allow tanks** in solo setup or as the multiplayer host before starting. Each starting tank becomes a rifleman. Tank production, tank works and armor research are disabled for everyone, including AI.

## Larger battlefields and new orders in 1.5.0

- **Six Roads** now covers 960 × 1,120 m. Each starting HQ is 435 m from the center. Six depots and six fuel yards lie along the ring roads.
- **Blackpine Pass** covers 528 × 616 m. Fight through the abbey, high pass and logging camp, with ten additional resource sites.
- **Canal Works** covers 480 × 560 m. Cross at one of seven bridges and fight for the docks, lock bridge and foundry. Ten other sites provide supplies and fuel.

On every map, each side starts with **720 victory points**. Holding two uncontested sectors drains one point per second from every opponent. Holding all three drains three points per second. With no majority, the drain pauses. Points already lost stay lost. At zero points or on losing its HQ, a side is eliminated.

In command view or on the **N** field map, choose **G** for Move or **F** for Attack-move. Right-click a destination. Hold **Shift** and right-click more destinations to queue up to 12 stops. You can change modes between stops. Blue legs pass enemies without engaging. Orange legs fight along the way. Target an uncontested flag with Attack-move to finish capturing it before continuing. Press **X** to clear the route. Without Shift, a new destination replaces the route.

Open **Kits** in command view. Buy once to equip every eligible soldier on your team for the match, including reinforcements. No selection is needed. Choose either **Grenadier** or **AT grenades** for all rifle and assault troops. That choice lasts the entire match. **HEAT rockets** upgrade all bazooka teams. **Field dressings** work alongside weapon kits on all infantry.

After a first-person death the camera returns to command view by default. Enable Switch on death in solo setup to take over the nearest free infantry within 45 m. The brief report identifies the attacker, weapon or unit type, and distance when available.

## Six Roads and rotating MG nests

Choose **Multiplayer → Create Room → Free-for-all**, or pick **Six Roads** under Battlefield. Each occupied post has its own headquarters, six starting units, supplies, fuel, upgrades and a 12-unit cap. Your army is always blue on your map. Other colors identify opponents. Press **L** to see which commander holds each post.

Start with **2–6 commanders**. For four friends, wait until the lobby shows four players and zero AI, then click **Start 4-way match**. Empty posts have no troops, HQ or victory points. Use **Fill with AI** only if you want all six posts occupied. Joining players replace fill-ins until launch. Select **+ AI** at a specific post to reserve it for a bot. All commanders start at HQ. The nearby S depot provides both resources. The ring roads lead to your neighbors, while the inner roads connect the chapel, foundry and orchard.

The last surviving commander wins. Eliminated commanders can watch from command view. Choosing Leave after launch forfeits your post. A dropped connection reserves it for 45 seconds. Keep the tab open while it reconnects automatically. The server saves a recovery point every five seconds during play. A room restart may rewind the last few seconds. Reloading the page discards the private reconnect credential. The host can regroup everyone after the match. **Team maps** returns the room to team play.

On any map, select **Build → MG nest**. Press **R** or click **Rotate 90°** to turn clockwise. **Shift+R** turns counterclockwise. The arrow and shaded arc show the firing direction. Left-click to build, Shift-click to keep placing, or right-click to cancel. The direction locks when you place the nest. Outside placement, R still orders a retreat or reloads in first person.

## Six-player team matches in 1.3.2

Choose **Multiplayer → Create Room → 3v3**. This reserves three seats per side, clears AI from the previous setup and balances the players. Anyone who joins goes to the smaller team. Players can change sides. Once both teams are full, the host can swap two names across the teams.

**Fill with AI** lets you play immediately. Until launch, a friend can join and replace a fill-in. AI you add with **+ Add AI** keeps its seat. Listed 3v3 rooms show how many people can still join. **Start 3v3** becomes available when all six seats have a player or AI. Press **3v3** again to return to custom teams.

For 3v3 and rooms with five or more people, the server sends changes to unit data between complete snapshots. It keeps separate copies for each side and sends a fresh snapshot on reconnection or a lineup change. The game still sends the same combat events and acknowledgments. Idle players send fewer updates, and remote turns follow the shortest path between aim directions.

## Snipers and recon in 1.3

Choose **Operation Iron Ridge** and start in the trenches or village. Press **V** to take an available sniper. Watch the approach from the firing step or the upstairs window. Try marking a soldier, then covering your squad as it crosses the open ground.

- **Right-click** once to raise the 4× scope. Right-click again to lower it. You can release the button between clicks. When stationary, hold **Shift** to steady your aim for up to 3.6 seconds. Release early to save breath. Going prone reduces recoil.
- Press **V** through the scope to mark a visible soldier or tank within 145 m. Teammates see the last known position in the world and on their maps for up to seven seconds. The marker stays where you placed it. Wait five seconds before another report.
- Click once to fire. The M43 is sighted for 75 m. Shots take time to arrive, so aim ahead of runners. After cycling the bolt or reloading, the sniper raises the scope again unless you clicked it off. **R** reloads the five-round magazine.
- An enemy with a clear view within 115 m can report your firing position to their team for three seconds. Move after firing. Use smoke or hard cover to cross an enemy sniper's view.
- Each player team starts with one sniper in place of a rifleman. A second costs 98 supplies and 8 fuel at the Barracks. The limit of two includes units in training. Sniper rounds cannot damage armor or structures.

The new rifle grip, working bolt, ejected brass and scope are drawn locally. The scope uses the existing camera so each frame renders the world once.

## First-person graphics in 1.2

Try the Val de Saire freight yard with the M1, then switch to an assault soldier in the trenches at Hill 317. The lighting on the metal, wood, gloves and sleeves responds to the scene. Uniforms, webbing, helmets and packs help distinguish soldiers up close. Brickwork, wet tracks, sandbags, timber, grass and leaves now have more detail at ground level.

These changes run in each browser. Commands, collision, damage, unit stats and the network protocol are unchanged. Aim to bring finer detail into view. The game simplifies distant models and varies shadow updates, resolution and vegetation density to save rendering time. Press **P** for **Performance mode** on slower machines.

Open **Foothold-1.2-Comparison.html** locally to compare ten scenes using the slider. The shots are staged in the game engine with the HUD hidden. They include both maps.

## Operation Iron Ridge

Choose a battlefield under the title for solo play. In a room, the host chooses **Battlefield** and **Start** in the team lobby. Everyone sees both choices. Regroup after a match to change maps with the same players.

- **Trenches at B** starts your squad in the communication trenches on Hill 317. Take the left bend for the flag or go right to approach from the side. Tap **F** to call nearby troops. Climb short firing steps for a shot over the parapet. Face the wall and tap **Space** to vault, or follow a ramp out.
- Look for **MG** on the first-person map. Four concrete bunkers overlook the approaches. Stand behind the gun and face out through the slit to mount automatically. Hold left click for bursts, right click to aim, then crouch or walk away to disengage.
- **Village at A** starts outside a Bellcourt house. Check behind the interior wall and take the stairs on your right. Eight numbered houses have two playable floors. Go prone beneath the sill to break line of sight. Roofs lift away over friendly occupants in command view. An upstairs soldier given a ground order uses the stairs.
- **Command at HQ** lets you open on any front. Try armor through **Cider orchard at C** with infantry screening the rows of trees. Armor sent into a trench covers a ramp instead. Shells and rockets can break ground-floor wall sections, sandbags, hedges and low masonry. Upper floors remain standing. A new match restores the cover.

Both maps use the same production, upgrades, capture rules and victory conditions. In versus, both sides have equal forward deployments. In solo and co-op the opposing patrol can guard the first room or trench bend before the main advance.

## Playing with a trackpad

In first person, tap **X** once to run forward, then lift your hand off the keys and steer with the trackpad. Tap **X** again to stop. **W** or **S** takes back manual control. You can still strafe, fire and aim. Opening Field Orders, starting a squad order with F, pausing or changing soldiers cancels auto-run. In overhead command, **X** still halts selected units.

Press **P** or open the **Field Manual** for **Look sensitivity**. Try **150%** for shorter swipes. The sniper scope always toggles. Enable **Toggle aim on other weapons** to get the same controls on the rest of the unit roster. These preferences are saved in your browser when local storage is available. All other weapons default to hold-to-aim. Look sensitivity starts at 100%.

Some trackpads [temporarily suppress movement after a key press](https://learn.microsoft.com/en-us/windows-hardware/design/component-guidelines/touchpad-tuning-guidelines). The game can only use motion the browser receives. Auto-run lets you keep moving without holding W and Shift.

## Play with friends

1. Choose **Multiplayer** and enter your callsign. To host without sending links, check **List publicly** and click **Create room**. Your friends enter their callsigns on the same screen and click **Join** beside your name under **Open Rooms**. Anyone who opens the game can join a listed room.
2. Choose **Join South** or **Join North** in the team lobby. Each team has up to four slots in custom games or three in 3v3. A human or an AI fills one slot. The host can use the arrow beside another player's name to move them. When all slots are full, the host can swap two players by clicking one name on each team.
3. Choose your lineup, then have the host select the battlefield and starting position and click **Start match**. Click the battlefield to aim. In versus, a five-second countdown gives everyone time to get ready.

| To play | Lobby setup |
| --- | --- |
| 1v1 with two people | Click **Split players**. This divides the humans evenly and clears all AI slots. |
| 2v2 with two people | Split players, then click **+ Add AI** once on each side. |
| Free-for-all | Choose **Six Roads** for two to six independent armies. AI opponents are optional. |
| 3v3 | Choose **3v3**, let friends join or use **Fill with AI**, then select **Start 3v3**. |
| 2v2 or 4v4 with people only | Invite everyone, then split players. Use the team buttons to customize the lineup. |
| Mixed or uneven teams | Add AI on either side. Click the × next to an AI to remove it. Both sides need at least one participant. |
| Co-op | Choose **Co-op vs AI** to put up to four players on South against one North AI. Add more AI if desired. |

For invite-only play, keep **List publicly** unchecked and use **Copy invite**. The host can change visibility in the team lobby. Listings refresh every four seconds. A room leaves the list when it starts, closes or runs out of joinable seats. After a host change the room becomes unlisted. Removing a listing leaves existing invite links valid, so create a fresh private room for a new link.

Your team shares one base, army, production queues, supplies, fuel, upgrades, rank and victory. The enemy has a separate economy. Allies show in blue on your maps, regardless of your starting side. Teammates have gold callsigns and map numbers. The maps stay north-up in command and Field Orders. Your local first-person minimap rotates with your aim. **H** centers the overhead view on your own HQ.

**Tab** switches between command and a free unit. A teammate cannot take your soldier or tank while you control it. **N** opens Field Orders from first person. Teammates can replace each other's orders to free units. Each AI commands a detachment and spends team resources. Give orders to its troops or take control of them to override its plan.

**Esc** or **P** opens the menu with the invite link. Online games stay live through all menus and maps. The host can choose **End match** for an early report with no winner. **Regroup** on the results screen returns everyone to the lobby. **Leave room** exits individually. Host duties transfer when the host leaves. Late joiners take an available human slot, favoring the smaller team in versus. To change sides, return to the lobby.

Look beside your team name in the upper left in first person, or on the right in command view. **PING** shows your latest round trip to the server in milliseconds and updates every three seconds. **FPS** shows the number of frames your browser draws each second. In version 1.0.3, each human player in the match also sees the other players’ latest numbers under their own. Press **I** to hide or show these rows. Blue names are teammates and red names are opponents. A dash means a reading is unavailable or stale. The game shares readings only inside the match and leaves them out of Open Rooms.

If FPS drops, open **P** and enable **Performance mode**. This reduces 3D resolution, shadow updates and distant foliage while keeping the HUD sharp.

In 1.0.2 your client tracks which movement inputs the server has processed. Your latest movements remain visible as earlier inputs are confirmed. Other units move between timestamped positions, with at most 75 milliseconds of extrapolation when the next update is late. A ready trigger can prompt an earlier server update. The room still decides hits, ammunition and damage. High latency can delay hit markers.

Rooms close when empty, after 10 minutes of inactivity or after three hours. A room runs in memory and a server restart can end its match.

## Battle score

Hold **L** for a quick look in either view. Tap **L** to leave scores open, then tap again to close. The match continues while you read. In team games, your team appears first and your row is marked **YOU**. Six Roads ranks all commanders by score and marks eliminated players **OUT**. Scores update about once per second online. The final report appears automatically at victory, defeat or an early finish. A star marks the highest positive score, including ties. Winning still depends on the objectives.

| Contribution | Points |
| --- | ---: |
| Help capture a sector or resource point | 25 |
| Kill an enemy unit | 10 |
| Finish a building | 10 |
| Assist a kill with damage in the previous 10 seconds | 5 |
| Deploy a trained unit | 5 |
| Deal 10 damage to enemy units or buildings | 1 |

Every player’s **Kills** group shows **1st person** in green for kills while directly controlling a soldier or tank, **Troops** for kills by units under their command, and **Total** for the sum. A thrown grenade stays with its original thrower even after a switch. Each kill scores once. **Your record** also lists your personal deaths. Damage is limited to the target's remaining health. Buildings and training count on completion. Each commander with one or more troops present when a point changes hands earns one capture. The team gets a single capture for the point.

In shared armies the active pilot gets credit first. Otherwise squad leadership, AI assignment and the last commander or trainer determine credit. Unassigned troops count toward team totals and go to the sole commander when there is only one. Scores reset every match.

## Starting positions

- On Val de Saire, **Frontline** starts you with infantry at the freight yard. In versus, both teams deploy four infantry near B and start about 21 meters apart. In solo Training and Easy, a small patrol fights at B while your wings await orders.
- **Command at HQ** opens at your headquarters. In solo the same start is called **Deploy**.

Destroy the enemy HQ or drain its victory points. The 336 × 392 m Val de Saire map has five river crossings and six staging areas. In versus, each team begins with ten infantry, one tank, 290 supplies and 52 fuel. Artillery remains disabled on both sides. Without AI commanders, idle troops can still defend themselves. Your team controls all production and strategic orders.

## Start with Training in solo or co-op

Choose **Training → Frontline**, then press **N**. Click **West** then **A**, **Center** then **B**, and **East** then **C**. Press **N** again. Your troops will advance and you can lead the fight at B. The keyboard sequence with the map open is **4, 1, 5, 2, 6, 3**.

- **Training** is the default. The main enemy advance starts after 90 seconds. Enemy forces have no tanks, and your forces take 45% of normal damage.
- **Easy** gives you 50 seconds before the main advance. Your forces take 60% damage. The enemy can train one tank at a time after 160 seconds.
- Both give extra starting resources. In solo they pause the battle while Field Orders is open. **Recruit, Regular and Veteran** keep the battle running at 20% speed while planning.

- **Recruit** gives the main force 24 seconds before it advances. The enemy tank holds back for at least 65 seconds. Enemy commanders field one tank at a time and skip grenade throws.
- **Regular** gives you 10 seconds before the main force advances. Enemy commanders can field two tanks and throw grenades after 50 seconds.
- **Veteran** sends the main force after four seconds. Expect grenades from 25 seconds onward and a possible third tank after three minutes.

The Frontline patrol can fight immediately on every difficulty. In versus, both teams start equal and AI commanders issue their first strategic orders after four seconds.

## First-person minimap

The top-right compass rotates as you turn. The white arrow is your soldier or tank. The shaded wedge shows your horizontal field of view and narrows when you aim. Use **Alt + mouse wheel** to set the radius to **35, 60 or 100 m**. Press **N** to open the full north-up map and free the cursor. Press **N** or click **Back** to resume as the same soldier or tank.

- **Mint dots** show troops under your squad orders. **Blue dots** mark other allies. Tanks use rectangular symbols. A gold diamond marks your squad objective and dotted lines show movement orders.
- **Red contacts** show enemy units you spot or your troops engage. A sighting stays at its last known position and fades over three seconds if contact is lost. Structures and HQ locations remain visible. Command view retains full battlefield visibility.
- **A, B and C** mark victory sectors. Arrows on the rim point toward distant objectives. **S and F** mark supply and fuel points. Pale circles show smoke and orange circles show grenade impacts.

## Field Orders in first person

Your own unit stays under your control. Select other troops on the map or in the roster. Gold rings show who will receive the next order. Dotted lines show their destinations.

| With the map open | Action |
| --- | --- |
| Click, drag a box | Select one or more friendly units |
| Shift-click, Shift-drag | Toggle a unit or add a group |
| 4, 5, 6 or Space | Select West, Center, East or all other troops |
| G, F | Move without engaging, attack-move |
| Right-click terrain or a flag | Give the selected order |
| Right-click an enemy contact | Advance to its last reported position and prioritize it if spotted |
| Right-click an enemy building | Attack the building |
| Shift-right-click | Append a stop to the route |
| 1, 2, 3 | Advance to A, B or C |
| H, X, R | Come to your position, halt or withdraw to HQ |

## Lead a squad from first person

Choose **Frontline**. Aim at the rifleman across the freight yard. Hold **F**, move the mouse right to **Flank right**, then release **F**. Two rifles should cover the assault soldier at the start. Join the push or pick off enemies while the squad moves. Tap **F** to get everyone back on you. **Tab** switches to overhead command.

The order wheel locks the point under your crosshair up to 60 m away. In solo, battle runs at one-fifth speed while the wheel is open. Right-click to cancel, or let go without picking a direction. Number keys issue orders instantly. They keep their normal command functions in the overhead view.

| First-person key | Order | What the squad does |
| --- | --- | --- |
| F or 1 | Follow me | Form up behind you, return fire, and run to catch up. |
| 2 | Take cover | Spread along nearby sandbags, low walls or bridge rails. Aim at a specific piece of cover to favor it. Troops with no available spot kneel where they are. |
| 3 | Suppress | Rifles and Thompsons fire toward your mark for 10 seconds. They move into range when necessary and pin exposed infantry near the mark or in the approach. Smoke and walls block their sight. |
| 4 or 5 | Flank left or right | Part of the squad covers the approach for up to 14 seconds. The rest swing wide on your chosen side, close in and defend. A lone soldier flanks without covering fire. |
| 6 | Move up | Spread out at the mark and hold. Aim down at the ground to choose a closer spot. |
| 7 | Hold here | Each soldier stops and defends their own position. |
| 8 | Focus fire | Concentrate on a marked enemy. Aim at a visible unit or building before issuing the order. |

The nearest six friendly infantry within 45 m can respond, even if you're driving a tank. The squad keeps its assigned soldiers during a maneuver. Tank crews and distant groups stay on their existing orders. Double chevrons identify squadmates. The lower-left display shows the current order, individual health bars, leadership, suppression and your progress to the next promotion. A gold diamond marks your objective. Blue diamonds mark cover and flank routes.

Switching soldiers or returning to overhead command releases followers to their previous map orders. Other orders continue until finished or replaced. Right-clicking a map destination or pressing **X** with troops selected overrides their squad instructions.

## Leadership and morale

Nearby infantry shoot faster, hit more often and recover from suppression sooner while you control a unit. A personal tank kill lifts suppression and inspires nearby infantry for 12 seconds. If your unit is lost, inspiration ends and leadership bonuses and Rally go offline for 12 seconds. You can still fight and give orders.

Kills and captures earn XP during the current match. You keep your rank across unit switches and deaths. New matches start fresh.

| XP | Rank | Benefit |
| ---: | --- | --- |
| 0 | Corporal | Lead infantry within 24 m. |
| 3 | Sergeant | Leadership reaches 34 m. |
| 6 | Lieutenant | Press **T** to clear suppression and inspire nearby infantry for 10 seconds. Rally recharges in 40 seconds. |
| 10 | Captain | Soldiers carrying out your squad maneuvers move 20% faster. |

## Combat in 1.0.1

Try **Frontline** on Training. Hold right-click and put the rifle's front post on the soldier beyond the sandbags. Use short bursts with the Thompson. The first shot is the easiest to place, and holding the trigger causes a stronger upward and rightward pull. Tap **C** to kneel or **Z** to go prone. Fire just after starting a partial reload to interrupt it before the ammunition comes out. With an empty weapon you have to finish reloading.

Riflemen look for nearby sandbags, rails and walls with a clear line of fire. They can duck while reloading or recovering from fire. Assault troops can move laterally and shoot in bursts. Enemies need time to acquire a new target and will check sight again before shooting. A deliberate movement order or squad task takes priority over seeking a new position.

On Regular and Veteran, AI commanders can throw grenades at stationary troops in cover or close groups. A directional warning points toward the expected landing spot, and its ring counts down the remaining fuse. Move away immediately. Players can still use grenades on every difficulty. Artillery remains disabled.

The first shot of a ready weapon plays immediately online. The room validates the shot and decides ammunition, hits, kills and damage. With a slow connection a predicted flash or report can occasionally differ from a confirmed shot.

## Fighting in first person

Right-click to toggle the sniper scope or hold to aim with another weapon. Click for each M1 Garand shot, or hold the trigger for a Thompson burst. The weapon climbs as it fires, then settles. Moving, jumping and sustained fire widen the spread. Kneeling and going prone tighten it. Use Shift while aiming to reduce breathing sway.

You have an edge at close range. Controlled rifles and Thompsons hit harder within 12 m. Press **B** or middle-click for a short knife thrust, even during a reload. A clean hit takes down one infantryman. A miss leaves a short recovery window. AI infantry can strike back with a slower, weaker weapon butt. A wall, sandbags or stepping out of reach can stop a strike. Going prone reduces your reach. Tanks are immune to melee.

Tap **G** for a quick grenade. Hold **G** to see the arc and landing point, look down for a short toss or up for more distance, then release to throw. Right-click while holding **G** to cancel. You can throw over sandbags. A solid building stops the throw and shields infantry behind it. Standard grenades recharge in 12 seconds, Grenadier in 8 seconds and AT grenades in 16 seconds.

Listen for nearby shots, impacts, footsteps, reload clicks and the Garand's last-round ping. A close blast briefly muffles the mix. The game uses stereo panning and distance filtering. Use **M** to mute.

## First minute at HQ

1. Press **4** to pick the western detachment. Right-click **A** at the top of the screen. Use **5** and **B** for the center and **6** and **C** for the east. These shortcuts select living units currently in each area, so the groups will change as you maneuver.
2. **H** returns to HQ. Build a barracks and a supply depot on open ground near the HQ. A green preview means the site is clear. Build a tank works as soon as you can afford it.
3. Click a sector letter to inspect the fighting. Click a unit, then press **Tab** to take control. **Q** cycles to another unit. Map orders on the controlled unit resume when you leave unless a new command superseded them. If your unit falls, you return to command. Select your next soldier and press **Tab** to rejoin the fight.
4. Take a major sector to cut enemy HQ repairs. Stand within 9.6 m of a flag without enemies present to capture it. Hold S and F for income, and build within 32 m of HQ or 21 m of any held flag. Only A, B and C count for victory. Each side can field 30 units and own two supply depots.

## Reading the ground on Val de Saire

| Front | Opportunity | Risk |
| --- | --- | --- |
| A • Saint-Roch | Stone walls, alleys and the church square reward assault troops. Capture for supplies. | A machine gun can pin troops in the open. Go around it or deploy smoke. |
| B • Freight yard | Engage with long-range rifles and armor between the rail cars. Capture for supplies and fuel. | Unsupported tanks expose their flanks to ambushes from the sheds. |
| C • Sawmill | Send anti-tank teams around the log stacks. Capture for fuel. | The river funnels reinforcements onto bridges. Secure the approaches. |

## Counters and upgrades

- Riflemen outrange assault infantry. Assault troops deal high close-range damage. Sandbags and low walls reduce automatic fire damage for nearby infantry. A machine gun nest suppresses exposed infantry in a forward arc. Hover near a nest in command mode to see its reach.
- Anti-tank troops prioritize armor and have a long reload. Protect them with rifles. A tank absorbs small-arms fire, but a rear hit does more than twice the damage of a front hit. Reverse in first person to keep the hull facing the enemy. Tanks repair out of combat near HQ.
- In **Support**, research **Smoke kit** at a barracks. Press **E** with infantry selected to throw toward the cursor or crosshair, up to 25 m. Smoke clears suppression for the thrower and blocks automatic targeting past 5 m for 11 seconds. Each thrower recharges in 32 seconds. Manual shots can pass through smoke.
- **Tank works** offers one permanent choice for all tanks. **AP shells** deal 35% more damage against armor with a smaller blast radius. **Side skirts** reduce side damage by about 35% and leave the rear exposed.
- At three kills, veterans gain faster reloads and more accurate automatic fire. Veteran infantry heal faster out of battle. Withdraw them to protect the investment.

## Controls

| Command | Action |
| --- | --- |
| L | Hold for live scores or tap to toggle |
| WASD or arrows, middle mouse drag | Pan |
| Wheel | Zoom around pointer |
| Left click, drag a box, Shift-select | Select units |
| 4, 5, 6 | Select the west, center or east group |
| R, E | Withdraw to HQ, throw smoke toward cursor |
| Space, H, X | Select all, center on HQ, halt selected units |
| G, F | Move, attack-move |
| Right click, Shift-right click | Replace route, append a stop |
| Right click enemy | Focus fire |
| Minimap | Left click to pan, right click to issue orders |
| 1, 2, 3 | Reinforce, Build, Support |
| Tab or double-click a friendly unit | Take control |
| Right click or Esc | Cancel placement |

| First person | Action |
| --- | --- |
| WASD | Move relative to aim |
| X | Toggle auto-run. W or S resumes manual movement |
| Ctrl + 1–8 in command view | Save the selected troops as a squad. Switching and infantry squad orders use that squad. Buildings stay in the command group. Slot 9 is command-only. For overlapping squads, the last assigned or recalled matching squad takes priority. |
| Mouse wheel | Browse squadmates in first person. Click a highlighted unit to switch. Click outside, right-click, or stop scrolling for two seconds to dismiss. Ungrouped troops can browse the army. |
| N, Alt + mouse wheel | Open or close Field Orders, zoom the local minimap |
| Mouse, left button, right button | Look, fire, toggle the sniper scope or hold to aim with other weapons |
| V | Take control of a free sniper or mark a target through the scope |
| R | Reload. Empty weapons reload automatically |
| Shift | Sprint forward while standing, or steady the weapon while aiming |
| C, Z | Toggle kneel or prone. Move while prone to crawl |
| Space | Vault low cover when facing it up close, otherwise jump. From prone, rise to one knee |
| B or middle click | Quick knife against nearby enemy infantry |
| G | Tap to throw a grenade or hold to aim and release to throw. In a tank, hold for the machine gun |
| F, hold F | Follow me, open the squad wheel |
| 1–8 | Issue squad orders directly |
| T | Rally at 6 XP |
| Q | Tap to take a visible friendly under the crosshair (75 m) or cycle squadmates (ungrouped infantry within 45 m). Hold to choose a unit with the mouse, scroll through all units including tanks, then release. Right-click cancels. |
| E | Deploy smoke after kit research |
| Tab | Return to command and resume existing orders |
| P or Esc, M | Pause or release the mouse, toggle effects |

## Development

The preprocessed 3D assets and texture files are in **assets/**. See [CREDITS.md](CREDITS.md) for source links, authors, licenses and modifications. No extra model downloads are required.

Use Node.js and pnpm. Run `pnpm install --ignore-scripts`, then `pnpm build`. This refreshes the asset credits and embeds the engine, game, assets and license in Foothold.html. Run `pnpm test` for simulation and graphics checks. Run `node test/matchups.mjs` for seventeen sets of 120 combat trials on open ground. The optional browser tests in test/ use Playwright and desktop Chrome. Run `node test/trios.cjs http://127.0.0.1:8893/` against a local Worker to test a full room with two rendered players and four additional network clients. Set ONE_VIEW=1 for one rendered player and five network clients. Both configurations report network timing, movement acknowledgments and payload sizes. To isolate networking, run `node test/trios-network.cjs http://127.0.0.1:8893/` with the WS environment variable set to a local installation of the `ws` module. Set the PW environment variable to the installed Playwright module if outside the project. Browser tests assume the standard Windows Chrome path.

Iron Ridge uses ridge.js for terrain and layout, ridge-physics.js for movement and collision, and ridge-art.js for scenery. Run `node test/iron.cjs` for an offline browser walk through the map. Set `IRON=trench` or `IRON=village` when running the versus test to exercise the lobby map selector and both teams. The simulation is in sim.js, combat.js, squad.js, front.js and navigation.js. The squad wheel and field indicators live in wheel.js. fieldmap.js renders the first-person map and shared terrain. maporders.js handles map selection and commands. difficulty.js sets the difficulty profiles. The renderer uses view.js, arms.js, particles.js, library.js, art.js, world.js, mesh.js and land.js. The new materials, character equipment, distance settings and ground detail live in finish.js, figures.js and foliage.js. main.js handles input and HUD. controls.js handles mouse event deduplication, movement keys and adaptive rendering. Run `node test/trackpad.cjs` to check sprint turns, auto-run, aim preferences and simulated high-refresh frames in Chrome. This test uses browser input and cannot measure physical touchpad filtering. fieldcraft.js handles AI movement in combat. sound.js mixes 24 embedded Sound samples with synthesized accents. Run `node test/mix.cjs` for a stereo audio check. test/frontline.cjs, test/squad.cjs, test/fieldmap.cjs and test/maporders.cjs exercise the actual release in Chrome. Run `node test/openings.mjs` to compare nine first-person openings across ten seeds. Run `node test/easy.mjs` to compare the three-order opening on both starts. test/combat.cjs uses a separate test build to inspect poses and animations.

## Cloudflare deployment

`pnpm build` also writes the hosted copy to **work/site/**. Only the HTML, headers and 55 game assets go into the static asset directory. **worker.js** accepts WebSockets at `/room/`, with a separate Fireteam Durable Object for each room. **teams.js** manages teams and AI slots. **match.js** runs the shared simulation and checks control and purchase requests. **netstate.js** transfers snapshots and **coop.js** manages the lobby, local movement prediction and remote players.

Run `node test/visual.cjs current` after building to capture ten first-person scenes. Five short camera sweeps measure frame time, draw calls and submitted triangles at 1280 × 720, including shadow passes. These measurements isolate rendering with a fixed simulation, a fixed resolution and the HUD hidden. Use the versus test for real gameplay. Set FAST=1 to test the reduced rendering resolution. Set FRAMES=180 for the longer sweeps used in the bundled comparison. Set STORAGE=1 to log the memory used by unique map vertex and index arrays. These figures exclude textures, instance transforms, animated units and browser memory. To rebuild the optional comparison viewer, capture the two versions under the tags before12 and after12 in the same test directory, then run `node test/compare.cjs`. The finished viewer embeds both sets of captures.

The release was deployed with Wrangler 4.92.0 using **wrangler.jsonc**. Run `pnpm dlx wrangler@4.92.0 dev --port 8884` from the project directory for local multiplayer. With Playwright available, `node test/versus.cjs` runs opposing browsers through a duel and a mixed 2v2. `node test/fullroom.cjs` checks up to eight player connections. `node test/online.cjs` and `node test/room.cjs` check co-op. Pass a hosted URL with its trailing slash as the first argument to test the live service. Run `node test/latency.cjs <url> 30` for a 30-second private 2v2 network sample. This runs four clients through one browser without rendering the match. Set `SLOW_GUEST=1` to simulate a delayed second player in the versus test. Set `FPS_SAMPLE=1` to move both human players in first person for a 12-sample ping and FPS check during the 2v2 test. Set `TEST_BROWSE=1` on a local server to test public discovery instead of invitation links. The browser tests store temporary screenshots in **test/**. Avoid sharing screenshots of active room links.

For a new deployment, choose an unused Worker name in **wrangler.jsonc** and use `pnpm dlx wrangler@4.92.0 deploy` after building. Keeping the existing name updates the current service on the signed-in account. No sign-in credentials are in the source package.

## Current limits

Four team maps support solo, online co-op and versus play. Six Roads supports online free-for-all matches with two to six commanders. The game has no integrated voice chat or saved matches. The commander has full map visibility. The eight numbered houses and four MG bunkers on Iron Ridge can be entered. Other buildings are closed scenery or base structures. Movement and damage use simplified shapes. Vehicle steering, crew animation, hands and wrecks are approximate. Opposing infantry share weapon models by role. Distant trees use simplified views and the renderer may reduce resolution on slower GPUs. This is a playable prototype. Balance values are an initial pass.
