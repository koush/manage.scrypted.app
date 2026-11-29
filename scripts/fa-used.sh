#!/bin/sh
cd "$(dirname "$0")/.." || exit 1

# find all fa- usages and write the tree shaken imports to ts files.
git grep -ohrE 'fa-light fa-[a-zA-Z0-9_-]+' -- src scripts | sed 's/fa-light //' | sort -u > scripts/fa-light-used.txt
git grep -ohrE 'fa-solid fa-[a-zA-Z0-9_-]+' -- src scripts | sed 's/fa-solid //' | sort -u > scripts/fa-solid-used.txt
git grep -ohrE 'fa-regular fa-[a-zA-Z0-9_-]+' -- src scripts | sed 's/fa-regular //' | sort -u > scripts/fa-regular-used.txt
{
    git grep -ohrE 'fa-brands fa-[a-zA-Z0-9_-]+' -- src scripts | sed 's/fa-brands //'
    git grep -ohrE 'fab fa-[a-zA-Z0-9_-]+' -- src scripts | sed 's/fab //'
} | sort -u > scripts/fa-brands-used.txt

# manage passes bare names ("fa-video") through getFaPrefix, which prepends the
# app's style prefix at runtime; scan those separately.
git grep -ohrE "[\"']fa-[a-zA-Z0-9_-]+[\"']" -- src scripts | sed -E "s/[\"']//g" | sort -u > scripts/fa-bare-used.txt

node scripts/fa-used.js
