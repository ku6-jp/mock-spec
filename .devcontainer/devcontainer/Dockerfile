FROM debian:trixie

# ビルド時の引数としてホスト機を使うユーザーのUIDとGIDを取得する
ARG IDE_UID
ARG IDE_GID

# devcontainerの一般的な慣習として、ソースツリーは/workspaces/<project>に置くためそれに習う
# /workspaces/<project>に直接マウント出来るため、/workspacesは必須ではないのだが
# 意味的には実体ディレクトリが有った方が良いと思われるので作っておく
RUN mkdir /workspaces

# 必要なソフトをインストール
# - git, ca-certificates, curl: Claude Codeインストール用
# - nodejs, npm: ブラウザ用ライブラリ(TypeScript)のビルドとテスト用
# - build-essential: Rustのビルドに必要なリンカなど
# - python3, ripgrep, jq: 開発作業の補助用
# - lib*, fonts-ipafont-gothic: ブラウザの自動テスト用(Chromeの実行に必要なライブラリと日本語フォント)
RUN apt update && apt install -y \
    adduser \
    git \
    ca-certificates \
    curl \
    nodejs \
    npm \
    build-essential \
    python3 \
    ripgrep \
    jq \
    libnspr4 \
    libnss3 \
    libatk1.0-0t64 \
    libatk-bridge2.0-0t64 \
    libxdamage1 \
    libxkbcommon0 \
    libasound2t64 \
    libatspi2.0-0t64 \
    fonts-ipafont-gothic \
    && rm -rf /var/lib/apt/lists/*

# IDEが接続時に使用するユーザーを作成する
# このユーザーは、引数として与えられたホスト機における利用者のUIDとGIDを使用する
# こうすることで、マウントしたディレクトリ内での操作時に、同じユーザーが操作することになる
RUN groupadd -g $IDE_GID ide
RUN adduser --uid $IDE_UID --ingroup ide ide

# ideユーザーに変更してホームディレクトリに移動
USER ide
WORKDIR /home/ide

# ideユーザーにClaude Code のネイティブインストール
RUN curl -fsSL https://claude.ai/install.sh | bash

# ideユーザーにRustをインストール(CLIの開発用)
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y

# PATHに$HOME/.local/binを追加
RUN echo 'export PATH="$HOME/.local/bin:$PATH"' >> .bashrc

# 一応rootに戻しておく
USER root

