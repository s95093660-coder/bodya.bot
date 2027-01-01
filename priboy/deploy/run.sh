#!/bin/sh
# Запуск внутри контейнера. Диск с прогрессом хостинги подключают от имени root:
# берём папку себе, а сам сервер работает без прав администратора.
set -e
game='exec node --disable-warning=ExperimentalWarning server/index.ts'
if [ "$(id -u)" = 0 ]; then
  data="${RAILWAY_VOLUME_MOUNT_PATH:-${DATA_DIR:-/data}}"
  mkdir -p "$data"
  chown -R node:node "$data"
  exec su node -s /bin/sh -c "$game"
fi
eval "$game"
