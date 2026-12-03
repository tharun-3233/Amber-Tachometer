# AMBER TACHOMETER

A self-contained, two-level physics puzzle for the browser. Govern linked flywheels in fossilized amber caverns, keep their RPM below the redlines, and survive the flooded works.

## Run with VS Code Live Server

1. Open this folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. Open `index.html` and select **Go Live** in the status bar (or right-click the file and choose **Open with Live Server**).
4. Play in the browser tab that opens.

No build step, package installation, backend, external fonts, or game assets are required.

## How to play

- **Play Game** opens the eight-page How to Play guide before Level 1. Use **Next**, **Previous**, and **Main Menu** to navigate; **Start Level 1** begins the game from the final page. **How to Play** on the main menu reopens the guide at any time. Press **Escape** from the guide to return to the menu.
- **A / Left Arrow** — lower the selected governor's RPM setpoint.
- **D / Right Arrow** — raise the selected governor's RPM setpoint.
- **W / Up Arrow** — select the next governor.
- **S / Down Arrow** — select the previous governor.
- **Space** — engage or release the selected governor.
- **P** — pause or resume.
- **R** — restart the current level.
- **Mouse** — click a governor to select it; click its lever to engage or release it; click the pause button to pause.

Changing a governor setpoint automatically engages it. Adjustments to an unavailable submerged or resin-locked governor are refused with an on-screen warning.

## The levels

1. **The First Rotor** — stabilize two coupled flywheels for 40 seconds.
2. **The Flooded Works** — manage four linked flywheels for 70 seconds. The tide rises in predictable ten-second steps; the lower lever submerges after the third rise. Resin drips telegraph their arrival and temporarily lock one governor at a time for three seconds.

A flywheel that stays above its redline for 2.5 seconds causes a redline breach. Use the other governors while a control is unavailable.
