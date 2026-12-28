#!/bin/bash
# Копия сайта на российском хостинге REG.RU: rinazolotareva.ru/bp24/. Берёт готовую сборку ветки из GitHub Actions
# (.github/workflows/ru.yml). Папку bp24 на хостинге заменяет целиком, остальное не трогает.
#   deploy-ru.sh [ветка]     по умолчанию main
set -eu
cd "$(dirname "$0")"
run=$(gh run list --workflow ru.yml --branch "${1:-main}" --status success --limit 1 --json databaseId,headSha --jq '.[0] | "\(.databaseId) \(.headSha[:7])"')
d=$(mktemp -d); trap 'rm -rf "$d"' EXIT
gh run download "${run% *}" -n site-ru -D "$d"
test -f "$d/try/index.html"
source ~/rina-site/.ftp-creds  # после gh: в файле своя HOME, с ней gh не входит
# пока адрес не выбран, поисковикам копию не показываем
printf 'ErrorDocument 404 /bp24/404.html\nHeader set X-Robots-Tag "noindex"\nAddDefaultCharset utf-8\n' > "$d/.htaccess"
timeout 500 lftp -e "set ssl:verify-certificate no; set net:timeout 15; set net:max-retries 3; mirror --reverse --delete --parallel=6 --ignore-time $d bp24; bye" -u "$USER,$PASS" "ftp://[2a00:f940:2:2:1:1:0:214]"
echo "выложена сборка ${run#* }: https://rinazolotareva.ru/bp24/"
