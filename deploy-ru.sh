#!/bin/bash
# Выкладка сайта bp24.vseti-site.ru на хостинг REG.RU (папка bp24 внутри rinazolotareva.ru). Берёт готовую сборку ветки из GitHub Actions
# (.github/workflows/ru.yml). Папку bp24 на хостинге заменяет целиком, остальное не трогает.
#   deploy-ru.sh [ветка]     по умолчанию main
set -eu
cd "$(dirname "$0")"
run=$(gh run list --workflow ru.yml --branch "${1:-main}" --status success --limit 1 --json databaseId,headSha --jq '.[0] | "\(.databaseId) \(.headSha[:7])"')
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
gh run download "${run% *}" -n site-ru -D "$d"
test -f "$d/try/index.html"
source ~/rina-site/.ftp-creds  # после gh: в файле своя HOME, с ней gh не входит
cat > "$d/.htaccess" <<'HT'
ErrorDocument 404 /404.html
AddDefaultCharset utf-8
RewriteEngine On
RewriteCond %{REQUEST_URI} !^/\.well-known/
RewriteCond %{HTTP_HOST} !=bp24.vseti-site.ru [OR]
RewriteCond %{HTTPS} !=on
RewriteRule ^(.*)$ https://bp24.vseti-site.ru/$1 [R=301,L]
HT
timeout 500 lftp -e "set ssl:verify-certificate no; set net:timeout 15; set net:max-retries 3; mirror --reverse --delete --parallel=6 --ignore-time $d bp24; bye" -u "$USER,$PASS" "ftp://[2a00:f940:2:2:1:1:0:214]"
echo "выложена сборка ${run#* }: https://bp24.vseti-site.ru/"
