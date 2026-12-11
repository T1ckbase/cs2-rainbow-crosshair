<div id="toc">
  <ul align="center" style="list-style: none">
    <summary>
      <h1>
        CS2 Rainbow Crosshair
      </h1>
    </summary>
  </ul>
</div>
<p align="center">
  <a href="/#readme">English</a>
  ·
  <a href="/zh-TW.md">中文</a>
</p>

## Features

- **Changes the crosshair color based on mouse movement**
- **Can sync the HUD color with the crosshair**
- **Supports multiple color palettes**
- **Supports adjustable speed**

## Usage

1. Download the latest [`cfg.zip`](https://github.com/T1ckbase/cs2-rainbow-crosshair/releases/latest/download/cfg.zip) from [Releases](https://github.com/T1ckbase/cs2-rainbow-crosshair/releases/latest) and extract it.
2. Place the `t1ckbase_rainbow_crosshair` folder in: `Steam/steamapps/common/Counter-Strike Global Offensive/game/csgo/cfg`.
3. Add the following commands to your `autoexec.cfg`.

```cfg
exec t1ckbase_rainbow_crosshair/init
rainbow_crosshair_on
```

## Aliases

| Command                                                     | Description                                  |
| ----------------------------------------------------------- | -------------------------------------------- |
| `rainbow_crosshair_on`                                      | Turn the rainbow crosshair on.               |
| `rainbow_crosshair_off`                                     | Turn the rainbow crosshair off.              |
| `rainbow_crosshair_toggle`                                  | Toggle the rainbow crosshair on or off.      |
| `rainbow_crosshair_hud_sync_on`                             | Sync the HUD color with the crosshair color. |
| `rainbow_crosshair_hud_sync_off`                            | Stop syncing the HUD color.                  |
| `rainbow_crosshair_load_hsl`                                | Load the `hsl` palette.                      |
| `rainbow_crosshair_load_oklch`                              | Load the `oklch` palette.                    |
| `rainbow_crosshair_speed_1` to `rainbow_crosshair_speed_10` | Set the color change speed.                  |

## Color palette preview

|                             `hsl`                             |                              `oklch`                              |
| :-----------------------------------------------------------: | :---------------------------------------------------------------: |
| <img src="./assets/hsl.svg" width="90" height="90" alt="hsl"> | <img src="./assets/oklch.svg" width="90" height="90" alt="oklch"> |

<br/>

[Watch the CS2 rainbow crosshair preview](https://github.com/user-attachments/assets/0f0c74d4-9cc3-4000-8a3c-e960f30d1234)
