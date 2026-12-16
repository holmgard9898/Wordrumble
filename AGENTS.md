# Project rules

- Bomb badge rendering must support expired timers using the final danger effect; the game-over board still contains the expired bomb.
- Game dialogs and result overlays use the scoped `parchment-popup` theme in index.css; keep its token colors, transparent controls and full hit areas consistent without changing unrelated app dialogs.
- Coin mutations are serialized in the shared useCoins store; await confirmed spending before granting shop items, and keep guest balances separate from signed-in Cloud balances to prevent refunds and stale-balance restores.
- Adventure levels mount through AdventureLevelRoute with a level ID key; saving waits for ready, so previous-level state cannot trigger wins or overwrite the next level's save.
