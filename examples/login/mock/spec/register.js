// mock-spec が生成したファイルです。編集せず、元のYAMLを変更してください。
window.__MOCK_SPEC__ = {
  "screen": {
    "name": "会員登録画面",
    "descriptionHtml": "<p>新しい会員を登録するための画面。縦に長い画面のサンプル。</p>\n",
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
      "最大文字数"
    ],
    "popup": [
      "description",
      "種別",
      "必須",
      "最大文字数",
      "活性条件"
    ]
  },
  "elements": {
    "account": {
      "descriptionHtml": "<p>ログインに使う情報の入力欄をまとめた領域。</p>\n",
      "fields": [
        [
          "種別",
          "リスト"
        ]
      ]
    },
    "email": {
      "descriptionHtml": "<p>ログインIDとして使う。登録済みのアドレスは使えない。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "はい"
        ],
        [
          "最大文字数",
          "254"
        ]
      ]
    },
    "password": {
      "descriptionHtml": "<p>次の条件をすべて満たす文字列を入力する。</p>\n<ul>\n<li>8文字以上</li>\n<li>英字と数字を両方含む</li>\n</ul>\n",
      "fields": [
        [
          "種別",
          "パスワード入力"
        ],
        [
          "必須",
          "はい"
        ],
        [
          "最大文字数",
          "64"
        ]
      ]
    },
    "full-name": {
      "descriptionHtml": "<p>姓と名の間は空白で区切る。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "はい"
        ],
        [
          "最大文字数",
          "50"
        ]
      ]
    },
    "phone": {
      "descriptionHtml": "<p>ハイフンの有無は問わない。</p>\n",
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
          "13"
        ]
      ]
    },
    "postal-code": {
      "descriptionHtml": "<p>7桁の数字を入力する。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "はい"
        ],
        [
          "最大文字数",
          "7"
        ]
      ]
    },
    "address-search": {
      "descriptionHtml": "<p>郵便番号から住所を検索し、住所欄に入力する。</p>\n",
      "fields": [
        [
          "種別",
          "ボタン"
        ]
      ]
    },
    "address": {
      "descriptionHtml": "<p>都道府県から番地までを入力する。</p>\n",
      "fields": [
        [
          "種別",
          "テキスト入力"
        ],
        [
          "必須",
          "はい"
        ],
        [
          "最大文字数",
          "200"
        ]
      ]
    },
    "interests": {
      "descriptionHtml": "<p>興味のある分野を複数選択できる。</p>\n",
      "fields": [
        [
          "種別",
          "チェックボックス"
        ],
        [
          "必須",
          "いいえ"
        ]
      ]
    },
    "terms": {
      "descriptionHtml": "<p>規約の全文を、枠内でスクロールして読めるようにする。</p>\n",
      "fields": [
        [
          "種別",
          "リスト"
        ]
      ]
    },
    "agree": {
      "descriptionHtml": "<p>チェックするまで登録ボタンを押せない。</p>\n",
      "fields": [
        [
          "種別",
          "チェックボックス"
        ],
        [
          "必須",
          "はい"
        ]
      ]
    },
    "register-button": {
      "descriptionHtml": "<p>押下すると入力内容を検証し、会員を登録する。</p>\n<ul>\n<li>成功時は<strong>ログイン画面</strong>へ遷移する</li>\n<li>失敗時は、誤りのある項目の下にエラーを表示する</li>\n</ul>\n",
      "fields": [
        [
          "種別",
          "ボタン"
        ]
      ]
    },
    "back-link": {
      "descriptionHtml": "<p>入力内容を破棄してログイン画面へ戻る。</p>\n",
      "fields": [
        [
          "種別",
          "リンク"
        ]
      ]
    },
    "site-logo": {
      "descriptionHtml": "<p>押下するとトップ画面へ遷移する。</p>\n",
      "fields": [
        [
          "種別",
          "リンク"
        ],
        [
          "活性条件",
          "常に活性"
        ]
      ],
      "common": true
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
