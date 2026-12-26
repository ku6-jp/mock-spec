// mock-spec が生成したファイルです。編集せず、元のYAMLを変更してください。
window.__MOCK_SPEC__ = {
  "screen": {
    "name": "ログイン画面",
    "descriptionHtml": "<p>会員がログインするための画面。</p>\n",
    "fields": []
  },
  "layout": {
    "screen": [
      "description"
    ],
    "list": [
      "種別",
      "description",
      "必須",
      "最大文字数",
      "初期値"
    ],
    "popup": [
      "description",
      "種別",
      "必須",
      "最大文字数",
      "初期値",
      "活性条件"
    ]
  },
  "elements": {
    "site-logo": {
      "descriptionHtml": "<p>押下するとトップ画面へ遷移する。</p>\n",
      "fields": [
        [
          "種別",
          "リンク"
        ],
        [
          "活性条件",
          "常に非活性"
        ]
      ]
    },
    "login-id": {
      "descriptionHtml": "<p>会員登録時のメールアドレスを入力する。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "はい"
        ]
      ]
    },
    "password": {
      "descriptionHtml": "<p>入力内容は伏せ字で表示する。</p>\n",
      "fields": [
        [
          "種別",
          "パスワード入力"
        ],
        [
          "必須",
          "はい"
        ]
      ]
    },
    "login-button": {
      "descriptionHtml": "<p>押下すると認証を行う。</p>\n<ul>\n<li>成功時は<strong>トップ画面</strong>へ遷移する</li>\n<li>失敗時はエラーを表示する</li>\n</ul>\n<table><thead><tr><th>失敗の理由</th><th>メッセージ</th></tr></thead><tbody>\n<tr><td>未入力</td><td>IDとパスワードを入力してください</td></tr>\n<tr><td>不一致</td><td>IDまたはパスワードが違います</td></tr>\n</tbody></table>\n",
      "fields": [
        [
          "種別",
          "ボタン"
        ]
      ]
    },
    "notice": {
      "descriptionHtml": "<p>新しい順に最大3件表示する。</p>\n",
      "fields": [
        [
          "種別",
          "リスト"
        ]
      ]
    },
    "remember": {
      "descriptionHtml": "<p>チェックすると、次回からログインIDの入力を省略できる。</p>\n",
      "fields": [
        [
          "種別",
          "チェックボックス"
        ],
        [
          "初期値",
          "オフ"
        ]
      ]
    },
    "reset-link": {
      "descriptionHtml": "<p>押下すると再設定ダイアログを開く。</p>\n",
      "fields": [
        [
          "種別",
          "リンク"
        ]
      ]
    },
    "reset-send": {
      "descriptionHtml": "<p>入力されたアドレスに再設定用のURLを送る。</p>\n",
      "fields": [
        [
          "種別",
          "ボタン"
        ]
      ]
    },
    "header-search": {
      "descriptionHtml": "<p>全商品を対象に、商品名で検索する。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "いいえ"
        ],
        [
          "最大文字数",
          "50"
        ]
      ],
      "common": true
    }
  }
};
(() => {
  const script = document.createElement("script");
  script.src = new URL("mock-spec.js", document.currentScript.src).href;
  document.head.append(script);
})();
