#!/bin/bash
#
# Docker動作確認用: devcontainerにシェルで入る
#

docker exec -w /workspaces/mock-spec -i -t --user ide mock-spec-devcontainer /bin/bash
