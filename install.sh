#!/bin/bash
# Outdoor Brightness for Steam Deck OLED. No root, no Decky Loader.
#   curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash
#   curl -fsSL https://github.com/twe4k/steamdeck-outdoor-brightness/raw/main/install.sh | bash -s uninstall
# From a folder with the files: ./install.sh or ./install.sh uninstall
set -euo pipefail

REPO=twe4k/steamdeck-outdoor-brightness
NAME=outdoor-brightness
BIN=$HOME/.local/bin/$NAME
DIR=$HOME/.local/share/$NAME
UNIT=$NAME-menu.service
UNIT_FILE=$HOME/.config/systemd/user/$UNIT
DESKTOP=$HOME/.local/share/applications/$NAME.desktop
STEAM=$HOME/.steam/steam
FLAG=$STEAM/.cef-enable-remote-debugging

fail() { echo "$1" >&2; exit 1; }

uninstall() {
    # Gives the menu service time to bring back Steam's own scale and brightness.
    if [[ -x $BIN ]]; then "$BIN" off || true; sleep 3; fi
    systemctl --user disable --now "$UNIT" 2>/dev/null || true
    # Turn off Steam's debugging port only if this installer turned it on and Decky does not need it.
    if [[ -e $DIR/we-enabled-cef && ! -d $HOME/homebrew ]]; then rm -f "$FLAG"; fi
    rm -f "$UNIT_FILE" "$BIN" "$DESKTOP" "$DIR"/{outdoor-brightness,ui.js,we-enabled-cef}
    rmdir "$DIR" 2>/dev/null || true
    systemctl --user daemon-reload
    echo "Removed. If you added the shortcut to your Steam library, delete it there by hand."
}

install_files() {
    local src
    src=$(dirname -- "${BASH_SOURCE[0]:-/nowhere/x}")
    if [[ ! -f $src/ui.js || ! -f $src/outdoor-brightness ]]; then  # started through curl
        TMP=$(mktemp -d)
        trap 'rm -rf "$TMP"' EXIT
        echo "Downloading…"
        curl -fsSL "https://github.com/$REPO/archive/refs/heads/main.tar.gz" | tar -xz -C "$TMP" --strip-components=1 ||
            fail "Download failed. Check the network and try again."
        src=$TMP
    fi

    # Early versions kept the mode in a separate service; stop it if it is still there.
    systemctl --user stop "$NAME.service" 2>/dev/null || true

    mkdir -p "$DIR" "$(dirname "$BIN")" "$(dirname "$UNIT_FILE")" "$(dirname "$DESKTOP")"
    install -m 755 "$src/outdoor-brightness" "$DIR/outdoor-brightness"
    install -m 644 "$src/ui.js" "$DIR/ui.js"
    ln -sfn "$DIR/outdoor-brightness" "$BIN"
    if [[ ! -e $FLAG ]]; then touch "$FLAG" "$DIR/we-enabled-cef"; fi

    cat > "$DESKTOP" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Outdoor Brightness
Exec=$BIN
Icon=brightness-high
Terminal=false
Categories=Game;
DESKTOP
    cat > "$UNIT_FILE" <<UNIT
[Unit]
Description=Outdoor Brightness in the Steam quick menu

[Service]
ExecStart=%h/.local/share/$NAME/outdoor-brightness menu
Restart=always
RestartSec=5

[Install]
WantedBy=default.target
UNIT
    systemctl --user daemon-reload
    systemctl --user enable --quiet "$UNIT"
    systemctl --user restart "$UNIT"
}

main() {
    if [[ ${1:-} == uninstall ]]; then uninstall; return; fi
    if [[ -n ${1:-} ]]; then fail "Usage: install.sh [uninstall]"; fi
    [[ $(cat /sys/class/dmi/id/product_name 2>/dev/null) == Galileo ]] ||
        fail "This works only on Steam Deck OLED."
    [[ -d $STEAM ]] || fail "Steam folder not found: $STEAM"
    install_files
    if curl -s -m 2 -o /dev/null http://127.0.0.1:8080/json; then
        echo "Done. Press the … button → Quick Settings → Brightness."
    else
        echo "Almost done: restart Steam (or the Deck) once, then press … → Quick Settings → Brightness."
    fi
}

# Everything is in functions, so a download cut in half runs nothing.
main "$@"
