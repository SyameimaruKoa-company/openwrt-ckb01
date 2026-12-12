#!/bin/sh
# Generic profile switcher for CKB01 OpenWrt.
# Help is in show_help() below.
# Synced config files (listed in sync.conf) live in common/etc-config
# and are shared by all profiles; every other /etc/config file is
# stored per profile.
BASE=/opt/apps/profiles
SYNC_CONF="$BASE/sync.conf"

show_help() {
    cat <<'HELP'
Usage: switch.sh <command> [args]

Commands:
  status              Show current profile, profiles, synced files
  switch <name>       Switch to profile <name>, save, reboot
  <name>              Same as switch <name>
  add <name>          Create profile from current settings
  delete <name>       Delete a profile (not the current one)
  sync-set <a,b,c>    Set synced (shared) config files, comma separated
  update              Snapshot running config, save
  -h, --help          Show this help

Profile names: lowercase letters, digits, hyphen, underscore.
HELP
}

synced() {
    if [ -f "$SYNC_CONF" ]; then
        cat "$SYNC_CONF"
    else
        for f in /etc/config/*; do
            n=$(basename "$f")
            case "$n" in network|firewall|dhcp|wireless) ;; *) echo "$n" ;; esac
        done
    fi
}

is_synced() {
    synced | grep -qx "$1"
}

valid_name() {
    case "$1" in
        ""|common|*[!a-z0-9_-]*) return 1 ;;
        *) return 0 ;;
    esac
}

snapshot() {
    cur=$(cat "$BASE/current")
    mkdir -p "$BASE/common/etc-config" "$BASE/$cur/etc-config"
    for f in /etc/config/*; do
        n=$(basename "$f")
        if is_synced "$n"; then
            cp -a "$f" "$BASE/common/etc-config/"
            rm -f "$BASE/$cur/etc-config/$n"
        else
            cp -a "$f" "$BASE/$cur/etc-config/"
        fi
    done
}

redistribute() {
    tmp=$(mktemp -d)
    for d in "$BASE"/*/; do
        p=$(basename "$d")
        [ "$p" = common ] && continue
        mkdir -p "$tmp/$p"
        cp -a "$BASE/common/etc-config/." "$tmp/$p/" 2>/dev/null
        cp -a "$BASE/$p/etc-config/." "$tmp/$p/" 2>/dev/null
    done
    rm -rf "$BASE/common/etc-config"
    mkdir -p "$BASE/common/etc-config"
    cur=$(cat "$BASE/current")
    for f in "$tmp/$cur"/*; do
        n=$(basename "$f")
        is_synced "$n" && cp -a "$f" "$BASE/common/etc-config/"
    done
    for d in "$BASE"/*/; do
        p=$(basename "$d")
        [ "$p" = common ] && continue
        rm -rf "$BASE/$p/etc-config"
        mkdir -p "$BASE/$p/etc-config"
        for f in "$tmp/$p"/*; do
            n=$(basename "$f")
            is_synced "$n" || cp -a "$f" "$BASE/$p/etc-config/"
        done
    done
    rm -rf "$tmp"
}

case "$1" in
    -h|--help|"")
        show_help
        ;;
    status)
        echo "current: $(cat "$BASE/current" 2>/dev/null)"
        for d in "$BASE"/*/; do
            n=$(basename "$d")
            [ "$n" = common ] && continue
            echo "profile: $n"
        done
        synced | sed 's/^/synced: /'
        for f in /etc/config/*; do echo "config: $(basename "$f")"; done
        ;;
    update)
        snapshot
        ckb01-save
        echo "profile $(cat "$BASE/current") + common updated"
        ;;
    add)
        valid_name "$2" || { echo "invalid profile name: $2" >&2; exit 1; }
        [ -d "$BASE/$2" ] && { echo "profile exists: $2" >&2; exit 1; }
        snapshot
        mkdir -p "$BASE/$2/etc-config"
        for f in /etc/config/*; do
            n=$(basename "$f")
            is_synced "$n" || cp -a "$f" "$BASE/$2/etc-config/"
        done
        ckb01-save || exit 1
        echo "profile $2 added"
        ;;
    delete)
        valid_name "$2" || { echo "invalid profile name: $2" >&2; exit 1; }
        [ "$2" = "$(cat "$BASE/current")" ] && { echo "cannot delete current profile" >&2; exit 1; }
        [ -d "$BASE/$2/etc-config" ] || { echo "unknown profile: $2" >&2; exit 1; }
        rm -rf "$BASE/$2"
        ckb01-save || exit 1
        echo "profile $2 deleted"
        ;;
    sync-set)
        snapshot
        echo "$2" | tr ',' '\n' | grep -v '^$' > "$SYNC_CONF"
        redistribute
        ckb01-save || exit 1
        echo "synced files updated"
        ;;
    switch)
        target="$2"
        [ -d "$BASE/$target/etc-config" ] || { echo "unknown profile: $target" >&2; exit 1; }
        snapshot
        rm -rf /etc/config/*
        cp -a "$BASE/common/etc-config/." /etc/config/
        cp -a "$BASE/$target/etc-config/." /etc/config/
        echo "$target" > "$BASE/current"
        ckb01-save || exit 1
        echo "switched to $target, rebooting"
        reboot
        ;;
    *)
        exec "$0" switch "$1"
        ;;
esac
