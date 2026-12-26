// mock-spec が生成したファイルです。編集せず、元のYAMLを変更してください。
window.__MOCK_SPEC__ = {
  "screen": {
    "name": "トップ画面",
    "descriptionHtml": "<p>ログイン後に最初に表示する画面。</p>\n",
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
    "recommend": {
      "descriptionHtml": "<p>購入履歴をもとに、おすすめの商品を4件表示する。</p>\n",
      "fields": [
        [
          "種別",
          "リスト"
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
