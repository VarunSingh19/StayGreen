# Decisions

One line per decision about a library, a rule or a trade-off, in the order they were made. Where two differ, the later one stands. What the app does is in [design.md](design.md).

| Decision                                                           | Why                                                                  |
| ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| Tauri 2, React, TypeScript, Tailwind                               | See "Approaches considered" in the design                            |
| No component library, icon set or bundled font                     | A handful of controls; native inputs are accessible and load nothing |
| The window is destroyed when closed, not hidden                    | WebView2 then uses no memory while the app sits in the tray          |
| The key is `F15`, pressed with `keybd_event`                       | It does nothing on a modern PC, and Windows counts it as activity    |
| `winreg` and our own startup entry instead of the autostart plugin | The path is quoted, and a moved app corrects its own entry           |
| `chrono` for local time                                            | Days and overnight shifts need real dates                            |
| Installer only, no portable zip                                    | One download, an uninstaller, and updates that work                  |
| Updates through Tauri's updater, checked with our signature        | A download that isn't ours is refused                                |
| All packages pinned to exact versions                              | An install never brings a release nobody looked at                   |
| MIT License                                                        | Anyone may use, change and share it                                  |
